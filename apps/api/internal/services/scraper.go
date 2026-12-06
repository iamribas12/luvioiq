package services

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"

	"github.com/PuerkitoBio/goquery"
	"github.com/showcraft/api/internal/models"
)

var (
	ErrInvalidURL = errors.New("invalid or disallowed url")

	hexColorRegex   = regexp.MustCompile(`#([0-9a-fA-F]{6})\b`)
	googleFontRegex = regexp.MustCompile(`family=([A-Za-z0-9+_ -]+)`)
)

func ValidatePublicURL(raw string) (*url.URL, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, ErrInvalidURL
	}
	if !strings.Contains(raw, "://") {
		raw = "https://" + raw
	}
	u, err := url.Parse(raw)
	if err != nil || u.Host == "" {
		return nil, ErrInvalidURL
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return nil, ErrInvalidURL
	}

	host := u.Hostname()
	if strings.EqualFold(host, "localhost") || strings.HasSuffix(strings.ToLower(host), ".local") {
		return nil, ErrInvalidURL
	}
	if ip := net.ParseIP(host); ip != nil {
		if isPrivateIP(ip) {
			return nil, ErrInvalidURL
		}
	}
	return u, nil
}

func isPrivateIP(ip net.IP) bool {
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified()
}

// ScrapeBrandKit fetches the target URL inside a dedicated Go goroutine and uses
// goquery to extract theme-color, favicon/logo URLs, and Google Font links.
func ScrapeBrandKit(ctx context.Context, rawURL string) (models.BrandKit, error) {
	u, err := ValidatePublicURL(rawURL)
	if err != nil {
		return models.BrandKit{}, err
	}

	ips, err := net.DefaultResolver.LookupIP(ctx, "ip", u.Hostname())
	if err == nil {
		for _, ip := range ips {
			if isPrivateIP(ip) {
				return models.BrandKit{}, ErrInvalidURL
			}
		}
	}

	type result struct {
		kit models.BrandKit
		err error
	}
	ch := make(chan result, 1)

	go func() {
		client := &http.Client{Timeout: 8 * time.Second}
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
		if reqErr != nil {
			ch <- result{err: reqErr}
			return
		}
		req.Header.Set("User-Agent", "LuvioIQ-BrandScraper/1.0 (+https://luvioiq.com)")

		resp, doErr := client.Do(req)
		if doErr != nil {
			ch <- result{err: doErr}
			return
		}
		defer resp.Body.Close()

		limited := io.LimitReader(resp.Body, 1024*1024)
		kit, parseErr := ParseBrandKitWithGoquery(u, limited)
		ch <- result{kit: kit, err: parseErr}
	}()

	select {
	case <-ctx.Done():
		return models.BrandKit{}, ctx.Err()
	case res := <-ch:
		return res.kit, res.err
	}
}

// ParseBrandKitWithGoquery parses an HTML stream using goquery to build a BrandKit.
func ParseBrandKitWithGoquery(baseURL *url.URL, r io.Reader) (models.BrandKit, error) {
	doc, err := goquery.NewDocumentFromReader(r)
	if err != nil {
		return models.BrandKit{}, err
	}

	kit := models.BrandKit{
		WebsiteURL:     baseURL.String(),
		PrimaryColor:   "#6366F1",
		SecondaryColor: "#10B981",
		BgColor:        "#09090B",
		TextColor:      "#FAFAFA",
		HeadingFont:    "Plus Jakarta Sans",
		BodyFont:       "Inter",
		LogoURL:        "",
		UpdatedAt:      time.Now().UTC(),
	}

	// 1. Extract <meta name="theme-color">
	if themeColor, exists := doc.Find(`meta[name="theme-color"]`).Attr("content"); exists {
		c := strings.TrimSpace(themeColor)
		if strings.HasPrefix(c, "#") && len(c) == 7 {
			kit.PrimaryColor = strings.ToUpper(c)
		}
	}

	// 2. Extract logo / favicon URLs (prefer apple-touch-icon, og:image, or icon)
	logoCandidates := []string{
		doc.Find(`link[rel="apple-touch-icon"]`).AttrOr("href", ""),
		doc.Find(`link[rel="icon"]`).AttrOr("href", ""),
		doc.Find(`link[rel="shortcut icon"]`).AttrOr("href", ""),
		doc.Find(`meta[property="og:image"]`).AttrOr("content", ""),
	}
	for _, rawLogo := range logoCandidates {
		rawLogo = strings.TrimSpace(rawLogo)
		if rawLogo == "" {
			continue
		}
		if resolved, resolveErr := baseURL.Parse(rawLogo); resolveErr == nil {
			kit.LogoURL = resolved.String()
			break
		}
	}

	// 3. Extract Google Font links
	var detectedFonts []string
	doc.Find(`link[href*="fonts.googleapis.com"]`).Each(func(_ int, sel *goquery.Selection) {
		href := sel.AttrOr("href", "")
		matches := googleFontRegex.FindAllStringSubmatch(href, -1)
		for _, m := range matches {
			if len(m) > 1 {
				name := strings.ReplaceAll(strings.Split(m[1], ":")[0], "+", " ")
				name = strings.TrimSpace(name)
				if name != "" {
					detectedFonts = append(detectedFonts, name)
				}
			}
		}
	})
	if len(detectedFonts) > 0 {
		kit.HeadingFont = detectedFonts[0]
		if len(detectedFonts) > 1 {
			kit.BodyFont = detectedFonts[1]
		} else {
			kit.BodyFont = detectedFonts[0]
		}
	}

	// 4. Collect distinct hex colors from style tags / inline styles
	htmlText, _ := doc.Html()
	colors := collectDistinctColors(htmlText)
	if kit.PrimaryColor == "#6366F1" && len(colors) > 0 {
		kit.PrimaryColor = colors[0]
	}
	if len(colors) > 1 {
		kit.SecondaryColor = colors[1]
	} else if len(colors) == 1 && colors[0] != kit.PrimaryColor {
		kit.SecondaryColor = colors[0]
	}

	return kit, nil
}

func collectDistinctColors(html string) []string {
	matches := hexColorRegex.FindAllStringSubmatch(html, 80)
	seen := map[string]bool{
		"#FFFFFF": true,
		"#000000": true,
		"#F8FAFC": true,
		"#F1F5F9": true,
		"#09090B": true,
	}
	var result []string
	for _, m := range matches {
		c := "#" + strings.ToUpper(m[1])
		if seen[c] {
			continue
		}
		seen[c] = true
		result = append(result, c)
		if len(result) >= 4 {
			break
		}
	}
	return result
}

type FetchedReview struct {
	Source     string `json:"source"`
	AuthorName string `json:"authorName"`
	AuthorRole string `json:"authorRole"`
	Content    string `json:"content"`
	URL        string `json:"url"`
}

func detectReviewPlatform(host string) string {
	h := strings.ToLower(host)
	switch {
	case strings.Contains(h, "twitter.com") || strings.Contains(h, "x.com"):
		return "X / Twitter"
	case strings.Contains(h, "linkedin.com"):
		return "LinkedIn"
	case strings.Contains(h, "g2.com"):
		return "G2"
	case strings.Contains(h, "trustpilot.com"):
		return "Trustpilot"
	case strings.Contains(h, "producthunt.com"):
		return "Product Hunt"
	case strings.Contains(h, "youtube.com") || strings.Contains(h, "youtu.be"):
		return "YouTube"
	default:
		return strings.TrimPrefix(h, "www.")
	}
}

// FetchReviewMetadata extracts author & quote metadata from public social posts or review URLs cleanly.
func FetchReviewMetadata(ctx context.Context, rawURL string) (FetchedReview, error) {
	u, err := ValidatePublicURL(rawURL)
	if err != nil {
		return FetchedReview{}, err
	}
	ips, err := net.DefaultResolver.LookupIP(ctx, "ip", u.Hostname())
	if err == nil {
		for _, ip := range ips {
			if isPrivateIP(ip) {
				return FetchedReview{}, ErrInvalidURL
			}
		}
	}

	source := detectReviewPlatform(u.Hostname())
	out := FetchedReview{Source: source, URL: u.String()}
	client := &http.Client{Timeout: 8 * time.Second}

	// Fast oEmbed adapter for X/Twitter & YouTube
	if source == "X / Twitter" || source == "YouTube" {
		oembedBase := "https://publish.twitter.com/oembed?omit_script=true&url="
		if source == "YouTube" {
			oembedBase = "https://www.youtube.com/oembed?format=json&url="
		}
		if req, rErr := http.NewRequestWithContext(ctx, http.MethodGet, oembedBase+url.QueryEscape(u.String()), nil); rErr == nil {
			if resp, dErr := client.Do(req); dErr == nil {
				defer resp.Body.Close()
				if resp.StatusCode == http.StatusOK {
					var oe struct {
						AuthorName string `json:"author_name"`
						Title      string `json:"title"`
						HTML       string `json:"html"`
					}
					if json.NewDecoder(io.LimitReader(resp.Body, 256*1024)).Decode(&oe) == nil && oe.AuthorName != "" {
						out.AuthorName = strings.TrimSpace(oe.AuthorName)
						if oe.Title != "" {
							out.Content = strings.TrimSpace(oe.Title)
						} else if oe.HTML != "" {
							if d, pErr := goquery.NewDocumentFromReader(strings.NewReader(oe.HTML)); pErr == nil {
								out.Content = strings.TrimSpace(d.Find("p").First().Text())
							}
						}
						return out, nil
					}
				}
			}
		}
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return out, err
	}
	req.Header.Set("User-Agent", "LuvioIQ-ReviewFetcher/1.0 (+https://luvioiq.com)")
	resp, err := client.Do(req)
	if err != nil {
		return out, err
	}
	defer resp.Body.Close()

	doc, err := goquery.NewDocumentFromReader(io.LimitReader(resp.Body, 512*1024))
	if err != nil {
		return out, err
	}

	title := strings.TrimSpace(doc.Find(`meta[property="og:title"]`).AttrOr("content", ""))
	if title == "" {
		title = strings.TrimSpace(doc.Find("title").First().Text())
	}
	desc := strings.TrimSpace(doc.Find(`meta[property="og:description"]`).AttrOr("content", ""))
	if desc == "" {
		desc = strings.TrimSpace(doc.Find(`meta[name="description"]`).AttrOr("content", ""))
	}
	author := strings.TrimSpace(doc.Find(`meta[name="author"]`).AttrOr("content", ""))
	if author == "" {
		author = strings.TrimSpace(strings.Split(strings.Split(title, ":")[0], " on ")[0])
	}

	out.AuthorName = author
	out.AuthorRole = source + " Reviewer"
	if desc != "" {
		out.Content = desc
	} else {
		out.Content = title
	}
	return out, nil
}

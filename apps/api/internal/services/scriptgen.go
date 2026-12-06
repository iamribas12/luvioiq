package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/models"
)

type ScriptService struct {
	cfg            config.Config
	client         *http.Client
	groqEndpoint   string
	geminiEndpoint string
}

func NewScriptService(cfg config.Config) *ScriptService {
	return &ScriptService{
		cfg:            cfg,
		client:         &http.Client{Timeout: 15 * time.Second},
		groqEndpoint:   "https://api.groq.com/openai/v1/chat/completions",
		geminiEndpoint: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
	}
}

func (s *ScriptService) SetEndpointsForTest(groqURL, geminiURL string) {
	if groqURL != "" {
		s.groqEndpoint = groqURL
	}
	if geminiURL != "" {
		s.geminiEndpoint = geminiURL
	}
}

func (s *ScriptService) GenerateShortFormScript(ctx context.Context, topic string) (models.GenerateScriptResponse, error) {
	topic = strings.TrimSpace(topic)
	if topic == "" {
		topic = "B2B product conversion"
	}

	if s.cfg.GroqAPIKey != "" {
		if resp, err := s.callGroq(ctx, topic); err == nil && len(resp.ScriptSegments) > 0 {
			return resp, nil
		}
	}

	if s.cfg.GeminiAPIKey != "" {
		if resp, err := s.callGemini(ctx, topic); err == nil && len(resp.ScriptSegments) > 0 {
			return resp, nil
		}
	}

	return fallbackScript(topic), nil
}

func buildScriptPrompt(topic string) string {
	return fmt.Sprintf(
		`Write a 30-second short-form B2B video script about %q. Return strict JSON only with schema: {"title": string, "script_segments": [{"text": string, "start_sec": number, "end_sec": number, "highlight_word": string}]}. Produce 1 punchy hook plus 5 timed segments covering 0 to 30 seconds.`,
		topic,
	)
}

func (s *ScriptService) callGroq(ctx context.Context, topic string) (models.GenerateScriptResponse, error) {
	payload := map[string]any{
		"model": "llama-3.1-8b-instant",
		"response_format": map[string]string{
			"type": "json_object",
		},
		"messages": []map[string]string{
			{"role": "system", "content": "You output strict JSON for 30-second product marketing video scripts."},
			{"role": "user", "content": buildScriptPrompt(topic)},
		},
	}
	body, _ := json.Marshal(payload)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.groqEndpoint, bytes.NewReader(body))
	if err != nil {
		return models.GenerateScriptResponse{}, err
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.GroqAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return models.GenerateScriptResponse{}, err
	}
	defer resp.Body.Close()

	var raw struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil || len(raw.Choices) == 0 {
		return models.GenerateScriptResponse{}, fmt.Errorf("groq decode error: status %d", resp.StatusCode)
	}

	var parsed struct {
		Title          string                 `json:"title"`
		ScriptSegments []models.ScriptSegment `json:"script_segments"`
	}
	if err := json.Unmarshal([]byte(raw.Choices[0].Message.Content), &parsed); err != nil {
		return models.GenerateScriptResponse{}, err
	}
	return models.GenerateScriptResponse{
		Title:          parsed.Title,
		Topic:          topic,
		Provider:       "groq",
		ScriptSegments: parsed.ScriptSegments,
	}, nil
}

func (s *ScriptService) callGemini(ctx context.Context, topic string) (models.GenerateScriptResponse, error) {
	payload := map[string]any{
		"contents": []map[string]any{
			{
				"parts": []map[string]string{
					{"text": buildScriptPrompt(topic)},
				},
			},
		},
		"generationConfig": map[string]any{
			"responseMimeType": "application/json",
		},
	}
	body, _ := json.Marshal(payload)
	url := fmt.Sprintf("%s?key=%s", s.geminiEndpoint, s.cfg.GeminiAPIKey)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return models.GenerateScriptResponse{}, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return models.GenerateScriptResponse{}, err
	}
	defer resp.Body.Close()

	var raw struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil ||
		len(raw.Candidates) == 0 ||
		len(raw.Candidates[0].Content.Parts) == 0 {
		return models.GenerateScriptResponse{}, fmt.Errorf("gemini decode error: status %d", resp.StatusCode)
	}

	var parsed struct {
		Title          string                 `json:"title"`
		ScriptSegments []models.ScriptSegment `json:"script_segments"`
	}
	if err := json.Unmarshal([]byte(raw.Candidates[0].Content.Parts[0].Text), &parsed); err != nil {
		return models.GenerateScriptResponse{}, err
	}
	return models.GenerateScriptResponse{
		Title:          parsed.Title,
		Topic:          topic,
		Provider:       "gemini",
		ScriptSegments: parsed.ScriptSegments,
	}, nil
}

func fallbackScript(topic string) models.GenerateScriptResponse {
	shortTopic := topic
	if len(shortTopic) > 42 {
		shortTopic = strings.TrimSpace(shortTopic[:42])
	}
	return models.GenerateScriptResponse{
		Title:    fmt.Sprintf("%s — 30s Launch Brief", shortTopic),
		Topic:    topic,
		Provider: "template",
		ScriptSegments: []models.ScriptSegment{
			{
				Text:          fmt.Sprintf("Most teams lose buyers before they ever explain %s.", shortTopic),
				StartSec:      0,
				EndSec:        5,
				HighlightWord: "lose",
			},
			{
				Text:          "Static landing pages force prospects to guess how your product works.",
				StartSec:      5,
				EndSec:        10,
				HighlightWord: "guess",
			},
			{
				Text:          "Instead, show verified customer proof and an interactive walkthrough upfront.",
				StartSec:      10,
				EndSec:        15,
				HighlightWord: "walkthrough",
			},
			{
				Text:          "Every asset inherits your brand colors, fonts, and layout rules automatically.",
				StartSec:      15,
				EndSec:        20,
				HighlightWord: "automatically",
			},
			{
				Text:          "Teams using interactive proof see up to 38% more qualified demo bookings.",
				StartSec:      20,
				EndSec:        25,
				HighlightWord: "38%",
			},
			{
				Text:          "Publish your next campaign across web and social in under ten minutes.",
				StartSec:      25,
				EndSec:        30,
				HighlightWord: "Publish",
			},
		},
	}
}

package services

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/showcraft/api/internal/config"
)

type EmailService struct {
	cfg      config.Config
	client   *http.Client
	endpoint string
}

func NewEmailService(cfg config.Config) *EmailService {
	return &EmailService{
		cfg:      cfg,
		client:   &http.Client{Timeout: 10 * time.Second},
		endpoint: "https://api.resend.com/emails",
	}
}

func (s *EmailService) IsConfigured() bool {
	return s.cfg.ResendAPIKey != ""
}

func (s *EmailService) SendPasswordReset(ctx context.Context, toEmail, resetURL string) error {
	if s.cfg.ResendAPIKey == "" {
		log.Printf("[email:dev] password reset link for %s -> %s", toEmail, resetURL)
		return nil
	}

	payload := map[string]any{
		"from":    s.cfg.EmailFrom,
		"to":      []string{toEmail},
		"subject": "Reset your LuvioIQ password",
		"html": fmt.Sprintf(
			`<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
				<h2 style="margin:0 0 12px;color:#0F172A;">Reset your LuvioIQ password</h2>
				<p style="color:#475569;line-height:1.5;">We received a request to reset your password. This link expires in 30 minutes.</p>
				<p style="margin:24px 0;">
					<a href="%s" style="display:inline-block;background:#5B5FEF;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;">Reset Password</a>
				</p>
				<p style="font-size:12px;color:#64748B;">If you didn't request this, you can safely ignore this email.</p>
			</div>`,
			resetURL,
		),
	}
	return s.sendResend(ctx, payload)
}

func (s *EmailService) SendWorkspaceInvite(ctx context.Context, toEmail, workspaceName, inviterName, acceptURL string) error {
	if s.cfg.ResendAPIKey == "" {
		log.Printf("[email:dev] workspace invite for %s to %s -> %s", toEmail, workspaceName, acceptURL)
		return nil
	}

	payload := map[string]any{
		"from":    s.cfg.EmailFrom,
		"to":      []string{toEmail},
		"subject": fmt.Sprintf("%s invited you to %s on LuvioIQ", inviterName, workspaceName),
		"html": fmt.Sprintf(
			`<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
				<h2 style="margin:0 0 12px;color:#0F172A;">Join %s on LuvioIQ</h2>
				<p style="color:#475569;line-height:1.5;">%s invited you to collaborate across testimonials, interactive product tours, 3D showcases, and campaigns.</p>
				<p style="margin:24px 0;">
					<a href="%s" style="display:inline-block;background:#5B5FEF;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;">Accept Invitation</a>
				</p>
			</div>`,
			workspaceName, inviterName, acceptURL,
		),
	}
	return s.sendResend(ctx, payload)
}

func (s *EmailService) sendResend(ctx context.Context, payload map[string]any) error {
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.endpoint, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.ResendAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return fmt.Errorf("resend email error: status %d", resp.StatusCode)
	}
	return nil
}

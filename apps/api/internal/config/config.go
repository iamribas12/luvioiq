package config

import (
	"os"
	"strings"
)

type Config struct {
	Port                  string
	AppEnv                string
	AppURL                string
	CORSOrigins           string
	JWTSecret             string
	CookieSecure          bool
	DatabaseURL           string
	RedisURL              string
	R2AccountID           string
	R2AccessKeyID         string
	R2SecretAccessKey     string
	R2Bucket              string
	R2PublicURL           string
	RazorpayKeyID              string
	RazorpayKeySecret          string
	RazorpayWebhookSecret      string
	RazorpayPlanStarterMonthly string
	RazorpayPlanStarterAnnual  string
	RazorpayPlanProMonthly     string
	RazorpayPlanProAnnual      string
	RazorpayPlanAgencyMonthly  string
	RazorpayPlanAgencyAnnual   string
	StripeWebhookSecret        string
	GeminiAPIKey          string
	GroqAPIKey            string
	MediaDir              string
	MediaPublicURL        string
	ResendAPIKey          string
	EmailFrom             string
}

func Load() Config {
	return Config{
		Port:                  getEnv("PORT", "8080"),
		AppEnv:                getEnv("APP_ENV", "development"),
		AppURL:                strings.TrimSuffix(getEnv("APP_URL", "http://localhost:5173"), "/"),
		CORSOrigins:           getEnv("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173"),
		JWTSecret:             getEnv("JWT_SECRET", "dev-secret-change-in-production"),
		CookieSecure:          strings.EqualFold(os.Getenv("COOKIE_SECURE"), "true"),
		DatabaseURL:           strings.TrimSpace(os.Getenv("DATABASE_URL")),
		RedisURL:              strings.TrimSpace(os.Getenv("REDIS_URL")),
		R2AccountID:           strings.TrimSpace(os.Getenv("R2_ACCOUNT_ID")),
		R2AccessKeyID:         strings.TrimSpace(os.Getenv("R2_ACCESS_KEY_ID")),
		R2SecretAccessKey:     strings.TrimSpace(os.Getenv("R2_SECRET_ACCESS_KEY")),
		R2Bucket:              getEnv("R2_BUCKET", "luvioiq-media"),
		R2PublicURL:           strings.TrimSuffix(strings.TrimSpace(os.Getenv("R2_PUBLIC_URL")), "/"),
		RazorpayKeyID:              strings.TrimSpace(os.Getenv("RAZORPAY_KEY_ID")),
		RazorpayKeySecret:          strings.TrimSpace(os.Getenv("RAZORPAY_KEY_SECRET")),
		RazorpayWebhookSecret:      strings.TrimSpace(os.Getenv("RAZORPAY_WEBHOOK_SECRET")),
		RazorpayPlanStarterMonthly: strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_STARTER_MONTHLY")),
		RazorpayPlanStarterAnnual:  strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_STARTER_ANNUAL")),
		RazorpayPlanProMonthly:     strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_PRO_MONTHLY")),
		RazorpayPlanProAnnual:      strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_PRO_ANNUAL")),
		RazorpayPlanAgencyMonthly:  strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_AGENCY_MONTHLY")),
		RazorpayPlanAgencyAnnual:   strings.TrimSpace(os.Getenv("RAZORPAY_PLAN_AGENCY_ANNUAL")),
		StripeWebhookSecret:        strings.TrimSpace(os.Getenv("STRIPE_WEBHOOK_SECRET")),
		GeminiAPIKey:          strings.TrimSpace(os.Getenv("GEMINI_API_KEY")),
		GroqAPIKey:            strings.TrimSpace(os.Getenv("GROQ_API_KEY")),
		MediaDir:              getEnv("MEDIA_DIR", "./data/uploads"),
		MediaPublicURL:        strings.TrimSuffix(strings.TrimSpace(os.Getenv("MEDIA_PUBLIC_URL")), "/"),
		ResendAPIKey:          strings.TrimSpace(os.Getenv("RESEND_API_KEY")),
		EmailFrom:             getEnv("EMAIL_FROM", "LuvioIQ <no-reply@luvioiq.com>"),
	}
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

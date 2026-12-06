package server

import (
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/showcraft/api/internal/cache"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/handlers"
	"github.com/showcraft/api/internal/services"
	"github.com/showcraft/api/internal/store"
)

func NewApp(cfg config.Config, st store.Store, r2 *services.R2Service, limiter *cache.RateLimiter) *fiber.App {
	app := fiber.New(fiber.Config{
		AppName:      "LuvioIQ Control Plane API",
		BodyLimit:    64 * 1024 * 1024,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
	})

	app.Use(recover.New())
	app.Use(logger.New())

	// Global Security Headers
	app.Use(func(c *fiber.Ctx) error {
		c.Set("X-Content-Type-Options", "nosniff")
		c.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		if !strings.HasPrefix(c.Path(), "/api/v1/public/") {
			c.Set("X-Frame-Options", "DENY")
		}
		return c.Next()
	})

	// Public embed & collector endpoints: allow any customer origin
	publicCORS := cors.New(cors.Config{
		AllowOrigins:     "*",
		AllowHeaders:     "Origin, Content-Type, Accept",
		AllowMethods:     "GET, POST, PUT, OPTIONS",
		AllowCredentials: false,
	})
	app.Use("/api/v1/public", func(c *fiber.Ctx) error {
		if c.Get("Access-Control-Request-Private-Network") == "true" {
			c.Set("Access-Control-Allow-Private-Network", "true")
		}
		return publicCORS(c)
	})

	// Authenticated /api/v1/* endpoints: strictly restricted to APP_URL (+ CORS_ORIGINS)
	allowedOrigins := cfg.AppURL
	if allowedOrigins == "" {
		allowedOrigins = "http://localhost:5173"
	}
	if cfg.CORSOrigins != "" && !strings.Contains(cfg.CORSOrigins, allowedOrigins) {
		allowedOrigins = allowedOrigins + "," + cfg.CORSOrigins
	} else if cfg.CORSOrigins != "" && cfg.AppEnv == "development" {
		allowedOrigins = cfg.CORSOrigins
	}

	privateCORS := cors.New(cors.Config{
		AllowOrigins:     allowedOrigins,
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization, X-Workspace-Id",
		AllowMethods:     "GET, POST, PUT, PATCH, DELETE, OPTIONS",
		AllowCredentials: true,
	})
	app.Use("/api/v1", func(c *fiber.Ctx) error {
		if strings.HasPrefix(c.Path(), "/api/v1/public") {
			return c.Next()
		}
		return privateCORS(c)
	})

	h := handlers.New(cfg, st, r2, limiter)
	h.Register(app)
	return app
}

package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/showcraft/api/internal/cache"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/server"
	"github.com/showcraft/api/internal/services"
	"github.com/showcraft/api/internal/store"
)

func main() {
	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	var st store.Store
	var pgStore *store.PostgresStore
	if cfg.DatabaseURL != "" {
		ps, err := store.NewPostgresStore(ctx, cfg.DatabaseURL)
		if err != nil {
			log.Printf("postgres unavailable (%v), falling back to in-memory store", err)
			st = store.NewMemoryStore()
		} else {
			pgStore = ps
			st = ps
		}
	} else {
		st = store.NewMemoryStore()
	}
	if pgStore != nil {
		defer pgStore.Close()
	}

	limiter := cache.NewRateLimiter(cfg.RedisURL, 120, time.Minute)
	r2 := services.NewR2Service(context.Background(), cfg)
	app := server.NewApp(cfg, st, r2, limiter)

	go func() {
		log.Printf("LuvioIQ API listening on :%s (store=%s, cache=%s)", cfg.Port, st.BackendName(), limiter.BackendName())
		if err := app.Listen(":" + cfg.Port); err != nil {
			log.Fatalf("server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	_ = app.ShutdownWithTimeout(5 * time.Second)
}

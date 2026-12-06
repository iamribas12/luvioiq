package cache

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/redis/go-redis/v9"
	"github.com/showcraft/api/internal/models"
)

type RateLimiter struct {
	redisClient *redis.Client
	mu          sync.Mutex
	buckets     map[string]memBucket
	sessions    map[string]time.Time
	planCache   map[string]cachedPlan
	limit       int
	window      time.Duration
}

type memBucket struct {
	count     int
	expiresAt time.Time
}

type cachedPlan struct {
	tier      models.PlanTier
	expiresAt time.Time
}

func NewRateLimiter(redisURL string, limit int, window time.Duration) *RateLimiter {
	rl := &RateLimiter{
		buckets:   make(map[string]memBucket),
		sessions:  make(map[string]time.Time),
		planCache: make(map[string]cachedPlan),
		limit:     limit,
		window:    window,
	}
	if redisURL != "" {
		opts, err := redis.ParseURL(redisURL)
		if err == nil {
			client := redis.NewClient(opts)
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()
			if err := client.Ping(ctx).Err(); err == nil {
				rl.redisClient = client
			} else {
				_ = client.Close()
			}
		}
	}
	return rl
}

func (rl *RateLimiter) BackendName() string {
	if rl.redisClient != nil {
		return "redis"
	}
	return "memory"
}

func (rl *RateLimiter) SetSession(ctx context.Context, sessionID, userID string, ttl time.Duration) {
	if rl.redisClient != nil {
		_ = rl.redisClient.Set(ctx, "session:"+sessionID, userID, ttl).Err()
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	rl.sessions[sessionID] = time.Now().Add(ttl)
}

func (rl *RateLimiter) HasSession(ctx context.Context, sessionID string) bool {
	if sessionID == "" {
		return false
	}
	if rl.redisClient != nil {
		n, err := rl.redisClient.Exists(ctx, "session:"+sessionID).Result()
		return err == nil && n > 0
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	exp, ok := rl.sessions[sessionID]
	return ok && time.Now().Before(exp)
}

func (rl *RateLimiter) DeleteSession(ctx context.Context, sessionID string) {
	if sessionID == "" {
		return
	}
	if rl.redisClient != nil {
		_ = rl.redisClient.Del(ctx, "session:"+sessionID).Err()
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	delete(rl.sessions, sessionID)
}

func (rl *RateLimiter) GetCachedPlan(ctx context.Context, workspaceID string) (models.PlanTier, bool) {
	if workspaceID == "" {
		return "", false
	}
	if rl.redisClient != nil {
		val, err := rl.redisClient.Get(ctx, "plan:"+workspaceID).Result()
		if err == nil && val != "" {
			return models.PlanTier(val), true
		}
		return "", false
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	entry, ok := rl.planCache[workspaceID]
	if ok && time.Now().Before(entry.expiresAt) {
		return entry.tier, true
	}
	return "", false
}

func (rl *RateLimiter) SetCachedPlan(ctx context.Context, workspaceID string, tier models.PlanTier, ttl time.Duration) {
	if workspaceID == "" {
		return
	}
	if rl.redisClient != nil {
		_ = rl.redisClient.Set(ctx, "plan:"+workspaceID, string(tier), ttl).Err()
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	rl.planCache[workspaceID] = cachedPlan{tier: tier, expiresAt: time.Now().Add(ttl)}
}

func (rl *RateLimiter) InvalidatePlanCache(ctx context.Context, workspaceID string) {
	if workspaceID == "" {
		return
	}
	if rl.redisClient != nil {
		_ = rl.redisClient.Del(ctx, "plan:"+workspaceID).Err()
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	delete(rl.planCache, workspaceID)
}

func (rl *RateLimiter) Middleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		key := fmt.Sprintf("rl:%s:%s", c.IP(), c.Path())
		allowed, remaining, err := rl.allow(c.Context(), key)
		if err == nil {
			c.Set("X-RateLimit-Limit", fmt.Sprintf("%d", rl.limit))
			c.Set("X-RateLimit-Remaining", fmt.Sprintf("%d", remaining))
			if !allowed {
				return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
					"error": "rate limit exceeded",
				})
			}
		}
		return c.Next()
	}
}

func (rl *RateLimiter) allow(ctx context.Context, key string) (bool, int, error) {
	if rl.redisClient != nil {
		pipe := rl.redisClient.TxPipeline()
		incr := pipe.Incr(ctx, key)
		pipe.Expire(ctx, key, rl.window)
		if _, err := pipe.Exec(ctx); err != nil {
			return true, rl.limit, err
		}
		count := int(incr.Val())
		rem := rl.limit - count
		if rem < 0 {
			rem = 0
		}
		return count <= rl.limit, rem, nil
	}

	rl.mu.Lock()
	defer rl.mu.Unlock()
	now := time.Now()
	b, ok := rl.buckets[key]
	if !ok || now.After(b.expiresAt) {
		b = memBucket{count: 1, expiresAt: now.Add(rl.window)}
		rl.buckets[key] = b
		return true, rl.limit - 1, nil
	}
	b.count++
	rl.buckets[key] = b
	rem := rl.limit - b.count
	if rem < 0 {
		rem = 0
	}
	return b.count <= rl.limit, rem, nil
}

package store

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/showcraft/api/internal/models"
	"github.com/showcraft/api/internal/services"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(ctx context.Context, databaseURL string) (*PostgresStore, error) {
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	ps := &PostgresStore{pool: pool}
	if err := ps.ensureSchemaAndSeed(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return ps, nil
}

func (s *PostgresStore) Close() { s.pool.Close() }

func (s *PostgresStore) BackendName() string { return "postgres" }

func (s *PostgresStore) ensureSchemaAndSeed(ctx context.Context) error {
	migrations := []string{
		`ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS custom_domain TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS domain_verified BOOLEAN NOT NULL DEFAULT FALSE`,
		`ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ`,
		`ALTER TABLE brand_kits ADD COLUMN IF NOT EXISTS default_testimonial_layout TEXT NOT NULL DEFAULT 'bento'`,
		`ALTER TABLE video_projects ADD COLUMN IF NOT EXISTS audio_r2_key TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE workspace_members ADD COLUMN IF NOT EXISTS invite_token TEXT NOT NULL DEFAULT ''`,
		`CREATE TABLE IF NOT EXISTS workspace_members (
			id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
			workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
			user_id UUID REFERENCES users(id) ON DELETE SET NULL,
			email TEXT NOT NULL,
			role TEXT NOT NULL DEFAULT 'editor',
			status TEXT NOT NULL DEFAULT 'invited',
			invite_token TEXT NOT NULL DEFAULT '',
			invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			UNIQUE(workspace_id, email)
		)`,
		`CREATE TABLE IF NOT EXISTS analytics_events (
			id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
			workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
			widget_type TEXT NOT NULL,
			target_slug TEXT NOT NULL DEFAULT '',
			event_name TEXT NOT NULL,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS password_reset_tokens (
			id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
			user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			token_hash TEXT UNIQUE NOT NULL,
			expires_at TIMESTAMPTZ NOT NULL,
			used BOOLEAN NOT NULL DEFAULT FALSE,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS usage_events (
			id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
			workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
			event_type TEXT NOT NULL,
			period_ym TEXT NOT NULL,
			count INT NOT NULL DEFAULT 0,
			UNIQUE(workspace_id, event_type, period_ym)
		)`,
	}
	for _, q := range migrations {
		if _, err := s.pool.Exec(ctx, q); err != nil {
			return err
		}
	}

	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM users`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		// Ensure demo headphones showcase and sample product tour exist for public /view links
		_, _ = s.pool.Exec(ctx, `
			INSERT INTO showcases_3d (workspace_id, title, slug, model_r2_key, variant, price_label, buy_now_url)
			SELECT id, 'Studio Reference Headphones', 'studio-headphones', '/models/studio-headphones.glb', 'split_ecommerce', '$349', 'https://luvioiq.com/pricing'
			FROM workspaces WHERE slug = 'luvioiq-hq'
			ON CONFLICT (slug) DO NOTHING
		`)
		_, _ = s.pool.Exec(ctx, `
			INSERT INTO product_tours (workspace_id, title, slug, frame_style, steps)
			SELECT id, 'Revenue Analytics Walkthrough', 'analytics-product-tour', 'browser', '[{"id":"step-1","x_percent":26,"y_percent":34,"zoom_scale":1.35,"title":"Net Revenue Pulse","description":"Track net dollar retention, expansion MRR, and cohort health from one unified view.","cta_text":"Inspect filters","cta_url":"#"},{"id":"step-2","x_percent":70,"y_percent":48,"zoom_scale":1.25,"title":"Cohort Drilldown","description":"Slice expansion revenue by acquisition channel and plan tier in real time.","cta_text":"Finish tour","cta_url":"#"}]'::jsonb
			FROM workspaces WHERE slug = 'luvioiq-hq'
			ON CONFLICT (slug) DO NOTHING
		`)
		return nil
	}

	hash, _ := services.HashPassword("luvioiq-demo")
	_, err := s.pool.Exec(ctx, `
		INSERT INTO users (id, email, password_hash, full_name)
		VALUES ($1, 'demo@luvioiq.com', $2, 'Alex Rivera')
		ON CONFLICT (email) DO NOTHING
	`, DemoUserID, hash)
	if err != nil {
		return err
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO workspaces (id, owner_id, name, slug, plan_tier)
		VALUES ($1, $2, 'LuvioIQ HQ', 'luvioiq-hq', 'pro')
		ON CONFLICT (slug) DO NOTHING
	`, DemoWorkspaceID, DemoUserID)
	if err != nil {
		return err
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
		VALUES ($1, $2, 'demo@luvioiq.com', 'owner', 'active')
		ON CONFLICT (workspace_id, email) DO NOTHING
	`, DemoWorkspaceID, DemoUserID)
	if err != nil {
		return err
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO showcases_3d (workspace_id, title, slug, model_r2_key, variant, price_label, buy_now_url)
		VALUES ($1, 'Studio Reference Headphones', 'studio-headphones', '/models/studio-headphones.glb', 'split_ecommerce', '$349', 'https://luvioiq.com/pricing')
		ON CONFLICT (slug) DO NOTHING
	`, DemoWorkspaceID)
	if err != nil {
		return err
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO product_tours (workspace_id, title, slug, frame_style, steps)
		VALUES ($1, 'Revenue Analytics Walkthrough', 'analytics-product-tour', 'browser', '[{"id":"step-1","x_percent":26,"y_percent":34,"zoom_scale":1.35,"title":"Net Revenue Pulse","description":"Track net dollar retention, expansion MRR, and cohort health from one unified view.","cta_text":"Inspect filters","cta_url":"#"},{"id":"step-2","x_percent":70,"y_percent":48,"zoom_scale":1.25,"title":"Cohort Drilldown","description":"Slice expansion revenue by acquisition channel and plan tier in real time.","cta_text":"Finish tour","cta_url":"#"}]'::jsonb)
		ON CONFLICT (slug) DO NOTHING
	`, DemoWorkspaceID)
	if err != nil {
		return err
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO brand_kits (workspace_id, website_url, primary_color, secondary_color, bg_color, text_color, heading_font, body_font, default_testimonial_layout)
		VALUES ($1, 'https://luvioiq.com', '#2563EB', '#10B981', '#0A0A0B', '#FAFAFA', 'Plus Jakarta Sans', 'Inter', 'bento')
		ON CONFLICT (workspace_id) DO NOTHING
	`, DemoWorkspaceID)
	return err
}

func (s *PostgresStore) CreateUserWithWorkspace(ctx context.Context, email, passwordHash, fullName, workspaceName string) (models.User, models.Workspace, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if strings.TrimSpace(workspaceName) == "" {
		workspaceName = fullName + "'s Workspace"
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.User{}, models.Workspace{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var user models.User
	err = tx.QueryRow(ctx, `
		INSERT INTO users (email, password_hash, full_name)
		VALUES ($1, $2, $3)
		RETURNING id, email, password_hash, full_name, created_at
	`, email, passwordHash, fullName).Scan(&user.ID, &user.Email, &user.PasswordHash, &user.FullName, &user.CreatedAt)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			return models.User{}, models.Workspace{}, ErrAlreadyExists
		}
		return models.User{}, models.Workspace{}, err
	}

	slug := slugify(workspaceName) + "-" + uuid.NewString()[:4]
	trialEnds := time.Now().UTC().Add(72 * time.Hour)
	var ws models.Workspace
	err = tx.QueryRow(ctx, `
		INSERT INTO workspaces (owner_id, name, slug, plan_tier, trial_ends_at)
		VALUES ($1, $2, $3, 'free', $4)
		RETURNING id, owner_id, name, slug, plan_tier, custom_domain, domain_verified, trial_ends_at, created_at
	`, user.ID, workspaceName, slug, trialEnds).Scan(&ws.ID, &ws.OwnerID, &ws.Name, &ws.Slug, &ws.PlanTier, &ws.CustomDomain, &ws.DomainVerified, &ws.TrialEndsAt, &ws.CreatedAt)
	if err != nil {
		return models.User{}, models.Workspace{}, err
	}

	_, err = tx.Exec(ctx, `INSERT INTO brand_kits (workspace_id) VALUES ($1)`, ws.ID)
	if err != nil {
		return models.User{}, models.Workspace{}, err
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
		VALUES ($1, $2, $3, 'owner', 'active')
		ON CONFLICT (workspace_id, email) DO NOTHING
	`, ws.ID, user.ID, email)
	if err != nil {
		return models.User{}, models.Workspace{}, err
	}

	// Auto-activate any pending invites for this user's email
	_, _ = tx.Exec(ctx, `
		UPDATE workspace_members SET user_id = $1, status = 'active'
		WHERE LOWER(email) = $2 AND status = 'invited'
	`, user.ID, email)

	if err := tx.Commit(ctx); err != nil {
		return models.User{}, models.Workspace{}, err
	}
	return user, ws, nil
}

func (s *PostgresStore) GetUserByEmail(ctx context.Context, email string) (models.User, error) {
	var u models.User
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, password_hash, full_name, created_at
		FROM users WHERE email = $1
	`, strings.ToLower(strings.TrimSpace(email))).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.FullName, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.User{}, ErrNotFound
	}
	return u, err
}

func (s *PostgresStore) GetUserByID(ctx context.Context, id string) (models.User, error) {
	var u models.User
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, password_hash, full_name, created_at
		FROM users WHERE id = $1
	`, id).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.FullName, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.User{}, ErrNotFound
	}
	return u, err
}

func (s *PostgresStore) ListWorkspacesByOwner(ctx context.Context, ownerID string) ([]models.Workspace, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT DISTINCT w.id, w.owner_id, w.name, w.slug, w.plan_tier, w.custom_domain, w.domain_verified, w.trial_ends_at, w.created_at
		FROM workspaces w
		LEFT JOIN workspace_members m ON m.workspace_id = w.id
		WHERE w.owner_id = $1 OR m.user_id = $1
		ORDER BY w.created_at ASC
	`, ownerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.Workspace{}
	for rows.Next() {
		var ws models.Workspace
		if err := rows.Scan(&ws.ID, &ws.OwnerID, &ws.Name, &ws.Slug, &ws.PlanTier, &ws.CustomDomain, &ws.DomainVerified, &ws.TrialEndsAt, &ws.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, ws)
	}
	return out, rows.Err()
}

func (s *PostgresStore) CanAccessWorkspace(ctx context.Context, userID, workspaceID string) bool {
	var allowed bool
	err := s.pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM workspaces w
			LEFT JOIN workspace_members m ON m.workspace_id = w.id
			WHERE w.id = $1 AND (w.owner_id = $2 OR m.user_id = $2)
		)
	`, workspaceID, userID).Scan(&allowed)
	return err == nil && allowed
}

func (s *PostgresStore) CreateWorkspace(ctx context.Context, ownerID, name string) (models.Workspace, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		name = "New Workspace"
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.Workspace{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// Inherit owner's highest plan tier across existing workspaces
	tier := models.PlanFree
	rows, err := tx.Query(ctx, `SELECT plan_tier FROM workspaces WHERE owner_id = $1`, ownerID)
	if err == nil {
		for rows.Next() {
			var p models.PlanTier
			if rows.Scan(&p) == nil && models.PlanRank(p) > models.PlanRank(tier) {
				tier = p
			}
		}
		rows.Close()
	}

	var ownerEmail string
	_ = tx.QueryRow(ctx, `SELECT email FROM users WHERE id = $1`, ownerID).Scan(&ownerEmail)

	slug := slugify(name) + "-" + uuid.NewString()[:4]
	var ws models.Workspace
	err = tx.QueryRow(ctx, `
		INSERT INTO workspaces (owner_id, name, slug, plan_tier, trial_ends_at)
		VALUES ($1, $2, $3, $4, NOW() + INTERVAL '72 hours')
		RETURNING id, owner_id, name, slug, plan_tier, custom_domain, domain_verified, trial_ends_at, created_at
	`, ownerID, name, slug, string(tier)).Scan(&ws.ID, &ws.OwnerID, &ws.Name, &ws.Slug, &ws.PlanTier, &ws.CustomDomain, &ws.DomainVerified, &ws.TrialEndsAt, &ws.CreatedAt)
	if err != nil {
		return models.Workspace{}, err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO brand_kits (workspace_id) VALUES ($1)`, ws.ID); err != nil {
		return models.Workspace{}, err
	}
	if ownerEmail != "" {
		_, _ = tx.Exec(ctx, `
			INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
			VALUES ($1, $2, $3, 'owner', 'active')
			ON CONFLICT (workspace_id, email) DO NOTHING
		`, ws.ID, ownerID, ownerEmail)
	}
	if err := tx.Commit(ctx); err != nil {
		return models.Workspace{}, err
	}
	return ws, nil
}

func (s *PostgresStore) UpdateWorkspace(ctx context.Context, workspaceID string, req models.UpdateWorkspaceRequest) (models.Workspace, error) {
	ws, err := s.GetWorkspaceByID(ctx, workspaceID)
	if err != nil {
		return models.Workspace{}, err
	}
	if name := strings.TrimSpace(req.Name); name != "" {
		ws.Name = name
	}
	if req.DomainVerified != nil {
		ws.DomainVerified = *req.DomainVerified
	}
	if req.CustomDomain != "" || strings.TrimSpace(req.Name) == "" {
		nextDomain := strings.TrimSpace(strings.ToLower(req.CustomDomain))
		if nextDomain != ws.CustomDomain && req.DomainVerified == nil {
			ws.DomainVerified = false
		}
		ws.CustomDomain = nextDomain
	}
	_, err = s.pool.Exec(ctx, `
		UPDATE workspaces SET name = $2, custom_domain = $3, domain_verified = $4 WHERE id = $1
	`, ws.ID, ws.Name, ws.CustomDomain, ws.DomainVerified)
	return ws, err
}

func (s *PostgresStore) SetWorkspaceTrialEnd(ctx context.Context, workspaceID string, trialEndsAt *time.Time) error {
	tag, err := s.pool.Exec(ctx, `UPDATE workspaces SET trial_ends_at = $2 WHERE id = $1`, workspaceID, trialEndsAt)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) ListWorkspaceMembers(ctx context.Context, workspaceID string) ([]models.WorkspaceMember, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, workspace_id, COALESCE(user_id::text, ''), email, role, status, invited_at
		FROM workspace_members WHERE workspace_id = $1 ORDER BY invited_at ASC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.WorkspaceMember{}
	for rows.Next() {
		var m models.WorkspaceMember
		if err := rows.Scan(&m.ID, &m.WorkspaceID, &m.UserID, &m.Email, &m.Role, &m.Status, &m.InvitedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

func (s *PostgresStore) AddWorkspaceMember(ctx context.Context, workspaceID, email, role string) (models.WorkspaceMember, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if role != "owner" && role != "editor" {
		role = "editor"
	}
	var userID string
	status := "invited"
	token := uuid.NewString()
	if err := s.pool.QueryRow(ctx, `SELECT id FROM users WHERE email = $1`, email).Scan(&userID); err == nil && userID != "" {
		status = "active"
		token = ""
	}
	var m models.WorkspaceMember
	var nullableUID *string
	if userID != "" {
		nullableUID = &userID
	}
	err := s.pool.QueryRow(ctx, `
		INSERT INTO workspace_members (workspace_id, user_id, email, role, status, invite_token)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, workspace_id, COALESCE(user_id::text, ''), email, role, status, invite_token, invited_at
	`, workspaceID, nullableUID, email, role, status, token).Scan(&m.ID, &m.WorkspaceID, &m.UserID, &m.Email, &m.Role, &m.Status, &m.InviteToken, &m.InvitedAt)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			return models.WorkspaceMember{}, ErrAlreadyExists
		}
		return models.WorkspaceMember{}, err
	}
	return m, nil
}

func (s *PostgresStore) AcceptWorkspaceInvite(ctx context.Context, userID, userEmail, token string) (models.Workspace, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return models.Workspace{}, ErrNotFound
	}
	var wsID string
	err := s.pool.QueryRow(ctx, `
		UPDATE workspace_members
		SET user_id = $1, status = 'active', invite_token = '', email = CASE WHEN email = '' THEN $2 ELSE email END
		WHERE invite_token = $3 AND invite_token <> ''
		RETURNING workspace_id
	`, userID, strings.ToLower(strings.TrimSpace(userEmail)), token).Scan(&wsID)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Workspace{}, ErrNotFound
	}
	if err != nil {
		return models.Workspace{}, err
	}
	return s.GetWorkspaceByID(ctx, wsID)
}

func (s *PostgresStore) DeleteWorkspaceMember(ctx context.Context, workspaceID, memberID string) error {
	var role string
	err := s.pool.QueryRow(ctx, `SELECT role FROM workspace_members WHERE id = $1 AND workspace_id = $2`, memberID, workspaceID).Scan(&role)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if role == "owner" {
		return errors.New("cannot remove workspace owner")
	}
	_, err = s.pool.Exec(ctx, `DELETE FROM workspace_members WHERE id = $1 AND workspace_id = $2`, memberID, workspaceID)
	return err
}

func (s *PostgresStore) CreatePasswordResetToken(ctx context.Context, email, tokenHash string, expiresAt time.Time) (models.User, error) {
	u, err := s.GetUserByEmail(ctx, email)
	if err != nil {
		return models.User{}, err
	}
	_, err = s.pool.Exec(ctx, `
		INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, u.ID, tokenHash, expiresAt)
	return u, err
}

func (s *PostgresStore) ConsumePasswordResetToken(ctx context.Context, tokenHash, newPasswordHash string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var tokenID, userID string
	var used bool
	var expiresAt time.Time
	err = tx.QueryRow(ctx, `
		SELECT id, user_id, used, expires_at
		FROM password_reset_tokens WHERE token_hash = $1 LIMIT 1
	`, tokenHash).Scan(&tokenID, &userID, &used, &expiresAt)
	if errors.Is(err, pgx.ErrNoRows) || used || time.Now().UTC().After(expiresAt) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `UPDATE users SET password_hash = $2 WHERE id = $1`, userID, newPasswordHash); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `UPDATE password_reset_tokens SET used = TRUE WHERE id = $1`, tokenID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (s *PostgresStore) GetWorkspaceByID(ctx context.Context, workspaceID string) (models.Workspace, error) {
	var ws models.Workspace
	err := s.pool.QueryRow(ctx, `
		SELECT id, owner_id, name, slug, plan_tier, custom_domain, domain_verified, trial_ends_at, created_at
		FROM workspaces WHERE id = $1
	`, workspaceID).Scan(&ws.ID, &ws.OwnerID, &ws.Name, &ws.Slug, &ws.PlanTier, &ws.CustomDomain, &ws.DomainVerified, &ws.TrialEndsAt, &ws.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Workspace{}, ErrNotFound
	}
	return ws, err
}

func (s *PostgresStore) GetWorkspaceBySlug(ctx context.Context, slug string) (models.Workspace, error) {
	var ws models.Workspace
	err := s.pool.QueryRow(ctx, `
		SELECT id, owner_id, name, slug, plan_tier, custom_domain, domain_verified, trial_ends_at, created_at
		FROM workspaces WHERE slug = $1 OR id::text = $1 LIMIT 1
	`, slug).Scan(&ws.ID, &ws.OwnerID, &ws.Name, &ws.Slug, &ws.PlanTier, &ws.CustomDomain, &ws.DomainVerified, &ws.TrialEndsAt, &ws.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Workspace{}, ErrNotFound
	}
	return ws, err
}

func (s *PostgresStore) GetBrandKit(ctx context.Context, workspaceID string) (models.BrandKit, error) {
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	var k models.BrandKit
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, website_url, primary_color, secondary_color, bg_color, text_color, heading_font, body_font, logo_url, default_testimonial_layout, updated_at
		FROM brand_kits WHERE workspace_id = $1 LIMIT 1
	`, workspaceID).Scan(&k.ID, &k.WorkspaceID, &k.WebsiteURL, &k.PrimaryColor, &k.SecondaryColor, &k.BgColor, &k.TextColor, &k.HeadingFont, &k.BodyFont, &k.LogoURL, &k.DefaultTestimonialLayout, &k.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.BrandKit{}, ErrNotFound
	}
	return k, err
}

func (s *PostgresStore) SaveBrandKit(ctx context.Context, workspaceID string, kit models.BrandKit) (models.BrandKit, error) {
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	if kit.DefaultTestimonialLayout == "" {
		kit.DefaultTestimonialLayout = "bento"
	}
	kit.WorkspaceID = workspaceID
	kit.UpdatedAt = time.Now().UTC()

	err := s.pool.QueryRow(ctx, `
		INSERT INTO brand_kits (workspace_id, website_url, primary_color, secondary_color, bg_color, text_color, heading_font, body_font, logo_url, default_testimonial_layout, updated_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
		ON CONFLICT (workspace_id) DO UPDATE SET
			website_url = EXCLUDED.website_url,
			primary_color = EXCLUDED.primary_color,
			secondary_color = EXCLUDED.secondary_color,
			bg_color = EXCLUDED.bg_color,
			text_color = EXCLUDED.text_color,
			heading_font = EXCLUDED.heading_font,
			body_font = EXCLUDED.body_font,
			logo_url = EXCLUDED.logo_url,
			default_testimonial_layout = EXCLUDED.default_testimonial_layout,
			updated_at = EXCLUDED.updated_at
		RETURNING id
	`, kit.WorkspaceID, kit.WebsiteURL, kit.PrimaryColor, kit.SecondaryColor, kit.BgColor, kit.TextColor, kit.HeadingFont, kit.BodyFont, kit.LogoURL, kit.DefaultTestimonialLayout, kit.UpdatedAt).Scan(&kit.ID)
	return kit, err
}

func (s *PostgresStore) ListTestimonials(ctx context.Context, workspaceID, status string) ([]models.Testimonial, error) {
	if workspaceID == "" {
		workspaceID = DemoWorkspaceID
	}
	query := `SELECT id, workspace_id, author_name, author_role, author_company, rating, content, video_r2_key, avatar_r2_key, status, created_at FROM testimonials WHERE workspace_id = $1`
	args := []any{workspaceID}
	if status != "" {
		query += ` AND status = $2`
		args = append(args, status)
	}
	query += ` ORDER BY created_at DESC`

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.Testimonial{}
	for rows.Next() {
		var t models.Testimonial
		if err := rows.Scan(&t.ID, &t.WorkspaceID, &t.AuthorName, &t.AuthorRole, &t.AuthorCompany, &t.Rating, &t.Content, &t.VideoR2Key, &t.AvatarR2Key, &t.Status, &t.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *PostgresStore) CreateTestimonial(ctx context.Context, t models.Testimonial) (models.Testimonial, error) {
	if t.WorkspaceID == "" {
		t.WorkspaceID = DemoWorkspaceID
	}
	if t.Rating < 1 || t.Rating > 5 {
		t.Rating = 5
	}
	if t.Status == "" {
		t.Status = models.TestimonialPending
	}
	err := s.pool.QueryRow(ctx, `
		INSERT INTO testimonials (workspace_id, author_name, author_role, author_company, rating, content, video_r2_key, avatar_r2_key, status)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
		RETURNING id, created_at
	`, t.WorkspaceID, t.AuthorName, t.AuthorRole, t.AuthorCompany, t.Rating, t.Content, t.VideoR2Key, t.AvatarR2Key, string(t.Status)).Scan(&t.ID, &t.CreatedAt)
	return t, err
}

func (s *PostgresStore) UpdateTestimonialStatus(ctx context.Context, workspaceID, id string, status models.TestimonialStatus) (models.Testimonial, error) {
	var t models.Testimonial
	err := s.pool.QueryRow(ctx, `
		UPDATE testimonials SET status = $3 WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)
		RETURNING id, workspace_id, author_name, author_role, author_company, rating, content, video_r2_key, avatar_r2_key, status, created_at
	`, id, workspaceID, string(status)).Scan(&t.ID, &t.WorkspaceID, &t.AuthorName, &t.AuthorRole, &t.AuthorCompany, &t.Rating, &t.Content, &t.VideoR2Key, &t.AvatarR2Key, &t.Status, &t.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Testimonial{}, ErrNotFound
	}
	return t, err
}

func (s *PostgresStore) UpdateTestimonial(ctx context.Context, workspaceID, id string, patch models.Testimonial) (models.Testimonial, error) {
	if patch.Rating < 1 || patch.Rating > 5 {
		patch.Rating = 5
	}
	var t models.Testimonial
	err := s.pool.QueryRow(ctx, `
		UPDATE testimonials
		SET author_name = COALESCE(NULLIF($3, ''), author_name),
		    author_role = $4,
		    author_company = $5,
		    rating = $6,
		    content = COALESCE(NULLIF($7, ''), content)
		WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)
		RETURNING id, workspace_id, author_name, author_role, author_company, rating, content, video_r2_key, avatar_r2_key, status, created_at
	`, id, workspaceID, strings.TrimSpace(patch.AuthorName), strings.TrimSpace(patch.AuthorRole), strings.TrimSpace(patch.AuthorCompany), patch.Rating, strings.TrimSpace(patch.Content)).Scan(
		&t.ID, &t.WorkspaceID, &t.AuthorName, &t.AuthorRole, &t.AuthorCompany, &t.Rating, &t.Content, &t.VideoR2Key, &t.AvatarR2Key, &t.Status, &t.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Testimonial{}, ErrNotFound
	}
	return t, err
}

func (s *PostgresStore) DeleteTestimonial(ctx context.Context, workspaceID, id string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM testimonials WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)`, id, workspaceID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) ListTours(ctx context.Context, workspaceID string) ([]models.ProductTour, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, workspace_id, title, slug, frame_style, steps, created_at
		FROM product_tours WHERE workspace_id = $1 ORDER BY created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.ProductTour{}
	for rows.Next() {
		var t models.ProductTour
		var stepsRaw []byte
		if err := rows.Scan(&t.ID, &t.WorkspaceID, &t.Title, &t.Slug, &t.FrameStyle, &stepsRaw, &t.CreatedAt); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(stepsRaw, &t.Steps)
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *PostgresStore) GetTourByIDOrSlug(ctx context.Context, idOrSlug string) (models.ProductTour, error) {
	var t models.ProductTour
	var stepsRaw []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, title, slug, frame_style, steps, created_at
		FROM product_tours WHERE id::text = $1 OR slug = $1 LIMIT 1
	`, idOrSlug).Scan(&t.ID, &t.WorkspaceID, &t.Title, &t.Slug, &t.FrameStyle, &stepsRaw, &t.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.ProductTour{}, ErrNotFound
	}
	if err != nil {
		return models.ProductTour{}, err
	}
	_ = json.Unmarshal(stepsRaw, &t.Steps)
	return t, nil
}

func (s *PostgresStore) CreateTour(ctx context.Context, tour models.ProductTour) (models.ProductTour, error) {
	if tour.Slug == "" {
		tour.Slug = slugify(tour.Title) + "-" + uuid.NewString()[:4]
	}
	if tour.FrameStyle == "" {
		tour.FrameStyle = models.FrameBrowser
	}
	if tour.Steps == nil {
		tour.Steps = []models.TourStep{}
	}
	stepsJSON, _ := json.Marshal(tour.Steps)
	err := s.pool.QueryRow(ctx, `
		INSERT INTO product_tours (workspace_id, title, slug, frame_style, steps)
		VALUES ($1,$2,$3,$4,$5)
		RETURNING id, created_at
	`, tour.WorkspaceID, tour.Title, tour.Slug, string(tour.FrameStyle), stepsJSON).Scan(&tour.ID, &tour.CreatedAt)
	return tour, err
}

func (s *PostgresStore) UpdateTour(ctx context.Context, workspaceID, id string, patch models.ProductTour) (models.ProductTour, error) {
	existing, err := s.GetTourByIDOrSlug(ctx, id)
	if err != nil {
		return models.ProductTour{}, err
	}
	if workspaceID != "" && existing.WorkspaceID != workspaceID {
		return models.ProductTour{}, ErrNotFound
	}
	if patch.Title != "" {
		existing.Title = patch.Title
	}
	if patch.FrameStyle != "" {
		existing.FrameStyle = patch.FrameStyle
	}
	if patch.Steps != nil {
		existing.Steps = patch.Steps
	}
	stepsJSON, _ := json.Marshal(existing.Steps)
	_, err = s.pool.Exec(ctx, `
		UPDATE product_tours SET title = $2, frame_style = $3, steps = $4 WHERE id = $1
	`, existing.ID, existing.Title, string(existing.FrameStyle), stepsJSON)
	return existing, err
}

func (s *PostgresStore) DeleteTour(ctx context.Context, workspaceID, id string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM product_tours WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)`, id, workspaceID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) ListShowcases3D(ctx context.Context, workspaceID string) ([]models.Showcase3D, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, workspace_id, title, slug, model_r2_key, poster_r2_key, variant, hotspots, color_swatches, buy_now_url, price_label, created_at
		FROM showcases_3d WHERE workspace_id = $1 ORDER BY created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.Showcase3D{}
	for rows.Next() {
		var sc models.Showcase3D
		var hotspotsRaw, swatchesRaw []byte
		if err := rows.Scan(&sc.ID, &sc.WorkspaceID, &sc.Title, &sc.Slug, &sc.ModelR2Key, &sc.PosterR2Key, &sc.Variant, &hotspotsRaw, &swatchesRaw, &sc.BuyNowURL, &sc.PriceLabel, &sc.CreatedAt); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(hotspotsRaw, &sc.Hotspots)
		_ = json.Unmarshal(swatchesRaw, &sc.ColorSwatches)
		out = append(out, sc)
	}
	return out, rows.Err()
}

func (s *PostgresStore) GetShowcase3DByIDOrSlug(ctx context.Context, idOrSlug string) (models.Showcase3D, error) {
	var sc models.Showcase3D
	var hotspotsRaw, swatchesRaw []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, title, slug, model_r2_key, poster_r2_key, variant, hotspots, color_swatches, buy_now_url, price_label, created_at
		FROM showcases_3d WHERE id::text = $1 OR slug = $1 LIMIT 1
	`, idOrSlug).Scan(&sc.ID, &sc.WorkspaceID, &sc.Title, &sc.Slug, &sc.ModelR2Key, &sc.PosterR2Key, &sc.Variant, &hotspotsRaw, &swatchesRaw, &sc.BuyNowURL, &sc.PriceLabel, &sc.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Showcase3D{}, ErrNotFound
	}
	if err != nil {
		return models.Showcase3D{}, err
	}
	_ = json.Unmarshal(hotspotsRaw, &sc.Hotspots)
	_ = json.Unmarshal(swatchesRaw, &sc.ColorSwatches)
	return sc, nil
}

func (s *PostgresStore) CreateShowcase3D(ctx context.Context, sc models.Showcase3D) (models.Showcase3D, error) {
	if sc.Slug == "" {
		sc.Slug = slugify(sc.Title) + "-" + uuid.NewString()[:4]
	}
	if sc.Variant == "" {
		sc.Variant = models.VariantDarkPedestal
	}
	if sc.Hotspots == nil {
		sc.Hotspots = []models.Hotspot3D{}
	}
	if sc.ColorSwatches == nil {
		sc.ColorSwatches = []models.ColorSwatch3D{}
	}
	hotspotsJSON, _ := json.Marshal(sc.Hotspots)
	swatchesJSON, _ := json.Marshal(sc.ColorSwatches)
	err := s.pool.QueryRow(ctx, `
		INSERT INTO showcases_3d (workspace_id, title, slug, model_r2_key, poster_r2_key, variant, hotspots, color_swatches, buy_now_url, price_label)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
		RETURNING id, created_at
	`, sc.WorkspaceID, sc.Title, sc.Slug, sc.ModelR2Key, sc.PosterR2Key, string(sc.Variant), hotspotsJSON, swatchesJSON, sc.BuyNowURL, sc.PriceLabel).Scan(&sc.ID, &sc.CreatedAt)
	return sc, err
}

func (s *PostgresStore) UpdateShowcase3D(ctx context.Context, workspaceID, id string, patch models.Showcase3D) (models.Showcase3D, error) {
	existing, err := s.GetShowcase3DByIDOrSlug(ctx, id)
	if err != nil {
		return models.Showcase3D{}, err
	}
	if workspaceID != "" && existing.WorkspaceID != workspaceID {
		return models.Showcase3D{}, ErrNotFound
	}
	if patch.Title != "" {
		existing.Title = patch.Title
	}
	if patch.ModelR2Key != "" {
		existing.ModelR2Key = patch.ModelR2Key
	}
	if patch.PosterR2Key != "" {
		existing.PosterR2Key = patch.PosterR2Key
	}
	if patch.Variant != "" {
		existing.Variant = patch.Variant
	}
	if patch.Hotspots != nil {
		existing.Hotspots = patch.Hotspots
	}
	if patch.ColorSwatches != nil {
		existing.ColorSwatches = patch.ColorSwatches
	}
	existing.BuyNowURL = patch.BuyNowURL
	existing.PriceLabel = patch.PriceLabel
	hotspotsJSON, _ := json.Marshal(existing.Hotspots)
	swatchesJSON, _ := json.Marshal(existing.ColorSwatches)
	_, err = s.pool.Exec(ctx, `
		UPDATE showcases_3d SET title = $2, model_r2_key = $3, poster_r2_key = $4, variant = $5, hotspots = $6, color_swatches = $7, buy_now_url = $8, price_label = $9 WHERE id = $1
	`, existing.ID, existing.Title, existing.ModelR2Key, existing.PosterR2Key, string(existing.Variant), hotspotsJSON, swatchesJSON, existing.BuyNowURL, existing.PriceLabel)
	return existing, err
}

func (s *PostgresStore) DeleteShowcase3D(ctx context.Context, workspaceID, id string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM showcases_3d WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)`, id, workspaceID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) GetSubscription(ctx context.Context, workspaceID string) (models.Subscription, error) {
	var sub models.Subscription
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, provider, provider_sub_id, plan_tier, status, current_period_end
		FROM subscriptions WHERE workspace_id = $1 LIMIT 1
	`, workspaceID).Scan(&sub.ID, &sub.WorkspaceID, &sub.Provider, &sub.ProviderSubID, &sub.PlanTier, &sub.Status, &sub.CurrentPeriodEnd)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Subscription{}, ErrNotFound
	}
	return sub, err
}

func (s *PostgresStore) UpsertSubscriptionAndPlan(ctx context.Context, workspaceID, provider, providerSubID string, plan models.PlanTier, status string, periodEnd time.Time) (models.Subscription, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.Subscription{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	effectiveTier := plan
	if status == "canceled" {
		effectiveTier = models.PlanFree
	}

	tag, err := tx.Exec(ctx, `UPDATE workspaces SET plan_tier = $2 WHERE id = $1`, workspaceID, string(effectiveTier))
	if err != nil {
		return models.Subscription{}, err
	}
	if tag.RowsAffected() == 0 {
		return models.Subscription{}, ErrNotFound
	}

	var sub models.Subscription
	err = tx.QueryRow(ctx, `
		INSERT INTO subscriptions (workspace_id, provider, provider_sub_id, plan_tier, status, current_period_end)
		VALUES ($1,$2,$3,$4,$5,$6)
		ON CONFLICT (workspace_id) DO UPDATE SET
			provider = EXCLUDED.provider,
			provider_sub_id = EXCLUDED.provider_sub_id,
			plan_tier = EXCLUDED.plan_tier,
			status = EXCLUDED.status,
			current_period_end = EXCLUDED.current_period_end
		RETURNING id, workspace_id, provider, provider_sub_id, plan_tier, status, current_period_end
	`, workspaceID, provider, providerSubID, string(plan), status, periodEnd).Scan(
		&sub.ID, &sub.WorkspaceID, &sub.Provider, &sub.ProviderSubID, &sub.PlanTier, &sub.Status, &sub.CurrentPeriodEnd,
	)
	if err != nil {
		return models.Subscription{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return models.Subscription{}, err
	}
	return sub, nil
}

func (s *PostgresStore) ListVideoProjects(ctx context.Context, workspaceID string) ([]models.VideoProject, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, workspace_id, title, topic_or_url, script_segments, caption_style, aspect_ratio, bg_media_r2_key, audio_r2_key, exported_r2_key, created_at
		FROM video_projects WHERE workspace_id = $1 ORDER BY created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.VideoProject{}
	for rows.Next() {
		var vp models.VideoProject
		var segRaw []byte
		if err := rows.Scan(&vp.ID, &vp.WorkspaceID, &vp.Title, &vp.TopicOrURL, &segRaw, &vp.CaptionStyle, &vp.AspectRatio, &vp.BgMediaR2Key, &vp.AudioR2Key, &vp.ExportedR2Key, &vp.CreatedAt); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(segRaw, &vp.ScriptSegments)
		out = append(out, vp)
	}
	return out, rows.Err()
}

func (s *PostgresStore) CreateVideoProject(ctx context.Context, v models.VideoProject) (models.VideoProject, error) {
	if v.CaptionStyle == "" {
		v.CaptionStyle = models.CaptionBoldCenter
	}
	if v.AspectRatio == "" {
		v.AspectRatio = models.Aspect9x16
	}
	segJSON, _ := json.Marshal(v.ScriptSegments)
	err := s.pool.QueryRow(ctx, `
		INSERT INTO video_projects (workspace_id, title, topic_or_url, script_segments, caption_style, aspect_ratio, bg_media_r2_key, audio_r2_key, exported_r2_key)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
		RETURNING id, created_at
	`, v.WorkspaceID, v.Title, v.TopicOrURL, segJSON, string(v.CaptionStyle), string(v.AspectRatio), v.BgMediaR2Key, v.AudioR2Key, v.ExportedR2Key).Scan(&v.ID, &v.CreatedAt)
	return v, err
}

func (s *PostgresStore) UpdateVideoProject(ctx context.Context, workspaceID, id string, patch models.VideoProject) (models.VideoProject, error) {
	var vp models.VideoProject
	var segRaw []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, title, topic_or_url, script_segments, caption_style, aspect_ratio, bg_media_r2_key, audio_r2_key, exported_r2_key, created_at
		FROM video_projects WHERE id::text = $1 AND ($2 = '' OR workspace_id::text = $2) LIMIT 1
	`, id, workspaceID).Scan(&vp.ID, &vp.WorkspaceID, &vp.Title, &vp.TopicOrURL, &segRaw, &vp.CaptionStyle, &vp.AspectRatio, &vp.BgMediaR2Key, &vp.AudioR2Key, &vp.ExportedR2Key, &vp.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.VideoProject{}, ErrNotFound
	}
	if err != nil {
		return models.VideoProject{}, err
	}
	_ = json.Unmarshal(segRaw, &vp.ScriptSegments)

	if patch.Title != "" {
		vp.Title = patch.Title
	}
	if patch.TopicOrURL != "" {
		vp.TopicOrURL = patch.TopicOrURL
	}
	if patch.ScriptSegments != nil {
		vp.ScriptSegments = patch.ScriptSegments
	}
	if patch.CaptionStyle != "" {
		vp.CaptionStyle = patch.CaptionStyle
	}
	if patch.AspectRatio != "" {
		vp.AspectRatio = patch.AspectRatio
	}
	if patch.BgMediaR2Key != "" {
		vp.BgMediaR2Key = patch.BgMediaR2Key
	}
	if patch.AudioR2Key != "" {
		vp.AudioR2Key = patch.AudioR2Key
	}
	if patch.ExportedR2Key != "" {
		vp.ExportedR2Key = patch.ExportedR2Key
	}

	segJSON, _ := json.Marshal(vp.ScriptSegments)
	_, err = s.pool.Exec(ctx, `
		UPDATE video_projects SET title = $2, topic_or_url = $3, script_segments = $4, caption_style = $5, aspect_ratio = $6, bg_media_r2_key = $7, audio_r2_key = $8, exported_r2_key = $9 WHERE id = $1
	`, vp.ID, vp.Title, vp.TopicOrURL, segJSON, string(vp.CaptionStyle), string(vp.AspectRatio), vp.BgMediaR2Key, vp.AudioR2Key, vp.ExportedR2Key)
	return vp, err
}

func (s *PostgresStore) GetVideoProjectByID(ctx context.Context, id string) (models.VideoProject, error) {
	var vp models.VideoProject
	var segRaw []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, title, topic_or_url, script_segments, caption_style, aspect_ratio, bg_media_r2_key, audio_r2_key, exported_r2_key, created_at
		FROM video_projects WHERE id::text = $1 LIMIT 1
	`, id).Scan(&vp.ID, &vp.WorkspaceID, &vp.Title, &vp.TopicOrURL, &segRaw, &vp.CaptionStyle, &vp.AspectRatio, &vp.BgMediaR2Key, &vp.AudioR2Key, &vp.ExportedR2Key, &vp.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.VideoProject{}, ErrNotFound
	}
	if err != nil {
		return models.VideoProject{}, err
	}
	_ = json.Unmarshal(segRaw, &vp.ScriptSegments)
	return vp, nil
}

func (s *PostgresStore) DeleteVideoProject(ctx context.Context, workspaceID, id string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM video_projects WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)`, id, workspaceID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) ListSocialDecks(ctx context.Context, workspaceID string) ([]models.SocialDeck, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, workspace_id, title, aspect_ratio, slides, created_at
		FROM social_decks WHERE workspace_id = $1 ORDER BY created_at DESC
	`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []models.SocialDeck{}
	for rows.Next() {
		var d models.SocialDeck
		var slidesRaw []byte
		if err := rows.Scan(&d.ID, &d.WorkspaceID, &d.Title, &d.AspectRatio, &slidesRaw, &d.CreatedAt); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(slidesRaw, &d.Slides)
		out = append(out, d)
	}
	return out, rows.Err()
}

func (s *PostgresStore) SaveSocialDeck(ctx context.Context, deck models.SocialDeck) (models.SocialDeck, error) {
	slidesJSON, _ := json.Marshal(deck.Slides)
	if deck.ID == "" {
		err := s.pool.QueryRow(ctx, `
			INSERT INTO social_decks (workspace_id, title, aspect_ratio, slides)
			VALUES ($1,$2,$3,$4)
			RETURNING id, created_at
		`, deck.WorkspaceID, deck.Title, deck.AspectRatio, slidesJSON).Scan(&deck.ID, &deck.CreatedAt)
		return deck, err
	}
	err := s.pool.QueryRow(ctx, `
		INSERT INTO social_decks (id, workspace_id, title, aspect_ratio, slides)
		VALUES ($1,$2,$3,$4,$5)
		ON CONFLICT (id) DO UPDATE SET
			title = EXCLUDED.title,
			aspect_ratio = EXCLUDED.aspect_ratio,
			slides = EXCLUDED.slides
		WHERE social_decks.workspace_id = EXCLUDED.workspace_id
		RETURNING created_at
	`, deck.ID, deck.WorkspaceID, deck.Title, deck.AspectRatio, slidesJSON).Scan(&deck.CreatedAt)
	return deck, err
}

func (s *PostgresStore) DeleteSocialDeck(ctx context.Context, workspaceID, id string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM social_decks WHERE id = $1 AND ($2 = '' OR workspace_id::text = $2)`, id, workspaceID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *PostgresStore) GetSocialDeckByID(ctx context.Context, id string) (models.SocialDeck, error) {
	var d models.SocialDeck
	var slidesRaw []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, workspace_id, title, aspect_ratio, slides, created_at
		FROM social_decks WHERE id::text = $1 LIMIT 1
	`, id).Scan(&d.ID, &d.WorkspaceID, &d.Title, &d.AspectRatio, &slidesRaw, &d.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.SocialDeck{}, ErrNotFound
	}
	if err != nil {
		return models.SocialDeck{}, err
	}
	_ = json.Unmarshal(slidesRaw, &d.Slides)
	return d, nil
}

func (s *PostgresStore) RecordAnalyticsEvent(ctx context.Context, workspaceID, widgetType, targetSlug, eventName string) error {
	_, err := s.pool.Exec(ctx, `
		INSERT INTO analytics_events (workspace_id, widget_type, target_slug, event_name)
		VALUES ($1, $2, $3, $4)
	`, workspaceID, widgetType, targetSlug, eventName)
	return err
}

func (s *PostgresStore) GetAnalyticsSummary(ctx context.Context, workspaceID string) (models.AnalyticsSummary, error) {
	summary := models.AnalyticsSummary{Breakdown: []models.WidgetMetric{}}
	rows, err := s.pool.Query(ctx, `
		SELECT widget_type, target_slug, event_name, COUNT(*)
		FROM analytics_events
		WHERE workspace_id = $1
		GROUP BY widget_type, target_slug, event_name
	`, workspaceID)
	if err != nil {
		return summary, err
	}
	defer rows.Close()

	byWidget := make(map[string]*models.WidgetMetric)
	for rows.Next() {
		var wType, tSlug, evName string
		var cnt int
		if err := rows.Scan(&wType, &tSlug, &evName, &cnt); err != nil {
			return summary, err
		}
		key := wType + "|" + tSlug
		m, exists := byWidget[key]
		if !exists {
			m = &models.WidgetMetric{WidgetType: wType, TargetSlug: tSlug}
			byWidget[key] = m
		}
		switch evName {
		case "view":
			summary.TotalViews += cnt
			m.Views += cnt
		case "play":
			summary.VideoPlays += cnt
			m.Clicks += cnt
		case "step_complete":
			summary.TourCompletions += cnt
			m.Clicks += cnt
		case "ar_open":
			summary.ArOpens += cnt
			m.Clicks += cnt
		case "cta_click":
			summary.CtaClicks += cnt
			m.Clicks += cnt
		}
	}
	for _, m := range byWidget {
		summary.Breakdown = append(summary.Breakdown, *m)
	}
	return summary, rows.Err()
}

func (s *PostgresStore) GetMonthlyUsage(ctx context.Context, workspaceID, eventType, periodYM string) (int, error) {
	var count int
	err := s.pool.QueryRow(ctx, `
		SELECT count FROM usage_events WHERE workspace_id = $1 AND event_type = $2 AND period_ym = $3 LIMIT 1
	`, workspaceID, eventType, periodYM).Scan(&count)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	return count, err
}

func (s *PostgresStore) IncrementMonthlyUsage(ctx context.Context, workspaceID, eventType, periodYM string) (int, error) {
	var count int
	err := s.pool.QueryRow(ctx, `
		INSERT INTO usage_events (workspace_id, event_type, period_ym, count)
		VALUES ($1, $2, $3, 1)
		ON CONFLICT (workspace_id, event_type, period_ym) DO UPDATE SET count = usage_events.count + 1
		RETURNING count
	`, workspaceID, eventType, periodYM).Scan(&count)
	return count, err
}

func (s *PostgresStore) RecordWebhookEvent(ctx context.Context, provider, eventType string, payload json.RawMessage) error {
	id := "wh-" + uuid.NewString()[:12]
	_, err := s.pool.Exec(ctx, `
		INSERT INTO webhook_events (id, provider, event_type, payload) VALUES ($1,$2,$3,$4)
	`, id, provider, eventType, payload)
	return err
}

package services

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"
	"github.com/showcraft/api/internal/config"
	"github.com/showcraft/api/internal/models"
)

var ErrUnsupportedMedia = errors.New("unsupported file extension")

var allowedExtensions = map[string]bool{
	".glb":  true,
	".gltf": true,
	".usdz": true,
	".mp4":  true,
	".webm": true,
	".mov":  true,
	".png":  true,
	".jpg":  true,
	".jpeg": true,
	".webp": true,
	".mp3":  true,
	".wav":  true,
}

type R2Service struct {
	cfg           config.Config
	presignClient *s3.PresignClient
}

func NewR2Service(ctx context.Context, cfg config.Config) *R2Service {
	svc := &R2Service{cfg: cfg}
	if cfg.R2AccountID == "" || cfg.R2AccessKeyID == "" || cfg.R2SecretAccessKey == "" {
		return svc
	}

	endpoint := fmt.Sprintf("https://%s.r2.cloudflarestorage.com", cfg.R2AccountID)
	awsCfg, err := awsconfig.LoadDefaultConfig(ctx,
		awsconfig.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(cfg.R2AccessKeyID, cfg.R2SecretAccessKey, "")),
		awsconfig.WithRegion("auto"),
	)
	if err != nil {
		return svc
	}

	client := s3.NewFromConfig(awsCfg, func(o *s3.Options) {
		o.BaseEndpoint = aws.String(endpoint)
		o.UsePathStyle = true
	})
	svc.presignClient = s3.NewPresignClient(client)
	return svc
}

func (s *R2Service) IsConfigured() bool {
	return s.presignClient != nil
}

func (s *R2Service) CreatePresignedUpload(ctx context.Context, req models.PresignRequest) (models.PresignResponse, error) {
	ext := strings.ToLower(filepath.Ext(req.FileName))
	if !allowedExtensions[ext] {
		return models.PresignResponse{}, fmt.Errorf("%w: %s", ErrUnsupportedMedia, ext)
	}

	studio := strings.TrimSpace(req.StudioType)
	if studio == "" {
		studio = "general"
	}
	objectKey := fmt.Sprintf("uploads/%s/%s%s", studio, uuid.NewString(), ext)
	contentType := strings.TrimSpace(req.ContentType)
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	publicBase := s.cfg.R2PublicURL
	if publicBase == "" {
		publicBase = fmt.Sprintf("https://%s.r2.dev", s.cfg.R2Bucket)
	}
	publicURL := fmt.Sprintf("%s/%s", publicBase, objectKey)

	if s.presignClient == nil {
		mediaBase := s.cfg.MediaPublicURL
		if mediaBase == "" {
			mediaBase = "/api/v1/public/media"
		}
		return models.PresignResponse{
			UploadURL: "/api/v1/storage/local?key=" + objectKey,
			PublicURL: mediaBase + "/" + objectKey,
			ObjectKey: objectKey,
			Mode:      "local",
		}, nil
	}

	presigned, err := s.presignClient.PresignPutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(s.cfg.R2Bucket),
		Key:         aws.String(objectKey),
		ContentType: aws.String(contentType),
	}, s3.WithPresignExpires(15*time.Minute))
	if err != nil {
		return models.PresignResponse{}, err
	}

	return models.PresignResponse{
		UploadURL: presigned.URL,
		PublicURL: publicURL,
		ObjectKey: objectKey,
		Mode:      "r2",
	}, nil
}

// ResolveLocalPath resolves an object key safely inside MediaDir, preventing path traversal.
func (s *R2Service) ResolveLocalPath(objectKey string) (string, error) {
	cleaned := filepath.Clean(strings.TrimPrefix(strings.TrimSpace(objectKey), "/"))
	if cleaned == "" || cleaned == "." || strings.HasPrefix(cleaned, "..") || filepath.IsAbs(cleaned) {
		return "", ErrUnsupportedMedia
	}
	ext := strings.ToLower(filepath.Ext(cleaned))
	if !allowedExtensions[ext] {
		return "", fmt.Errorf("%w: %s", ErrUnsupportedMedia, ext)
	}
	baseDir := s.cfg.MediaDir
	if baseDir == "" {
		baseDir = "./data/uploads"
	}
	absBase, err := filepath.Abs(baseDir)
	if err != nil {
		return "", err
	}
	target := filepath.Join(absBase, cleaned)
	rel, err := filepath.Rel(absBase, target)
	if err != nil || strings.HasPrefix(rel, "..") {
		return "", ErrUnsupportedMedia
	}
	return target, nil
}

// SaveLocalObject writes uploaded bytes under MediaDir when S3/R2 is not configured.
func (s *R2Service) SaveLocalObject(objectKey string, data []byte) (string, error) {
	target, err := s.ResolveLocalPath(objectKey)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return "", err
	}
	if err := os.WriteFile(target, data, 0o644); err != nil {
		return "", err
	}
	mediaBase := s.cfg.MediaPublicURL
	if mediaBase == "" {
		mediaBase = "/api/v1/public/media"
	}
	cleaned := strings.ReplaceAll(strings.TrimPrefix(strings.TrimSpace(objectKey), "/"), "\\", "/")
	return mediaBase + "/" + cleaned, nil
}

# Production Dokploy / Local API Dockerfile wrapper
FROM golang:1.23-alpine AS builder

WORKDIR /src
RUN apk add --no-cache ca-certificates git

COPY apps/api/go.mod apps/api/go.sum* ./
RUN go mod download

COPY apps/api/ ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o /out/showcraft-api ./cmd/server

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata \
  && adduser -D -u 10001 showcraft

COPY --from=builder /out/showcraft-api /usr/local/bin/showcraft-api

USER showcraft
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/showcraft-api"]

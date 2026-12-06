# Multi-stage Alpine Dockerfile (~18-22 MB final image) ready for Dokploy VPS deployment
FROM golang:1.23-alpine AS builder

WORKDIR /src
RUN apk add --no-cache ca-certificates git

COPY go.mod go.sum* ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o /out/showcraft-api ./cmd/server

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata \
  && adduser -D -u 10001 showcraft

COPY --from=builder /out/showcraft-api /usr/local/bin/showcraft-api

USER showcraft
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/showcraft-api"]

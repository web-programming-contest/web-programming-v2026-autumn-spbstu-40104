# syntax=docker/dockerfile:1.7

FROM golang:1.26-alpine AS build
WORKDIR /src
ENV CGO_ENABLED=0 \
    GOOS=linux \
    GOFLAGS=-trimpath

COPY backend/go.mod backend/go.sum ./
RUN go mod download

COPY backend/ ./
RUN go build -ldflags="-s -w" -o /out/server ./cmd/server \
 && go build -ldflags="-s -w" -o /out/manage ./cmd/manage

FROM alpine:3.21
RUN addgroup -S -g 65532 app \
 && adduser -S -D -H -u 65532 -G app app
WORKDIR /app
COPY --from=build --chown=65532:65532 /out/server /app/server
COPY --from=build --chown=65532:65532 /out/manage /app/manage
COPY --chown=65532:65532 backend/migrations /app/migrations
COPY --chown=65532:65532 backend/seed /app/seed
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/app/server"]

SHELL := /bin/sh
COMPOSE := docker compose

.PHONY: help env up down restart ps logs config test backend-test frontend-test e2e build reset demo-password

help:
	@printf '%s\n' \
	  'make up             Build images, create .env if needed and start the stack' \
	  'make env            Create .env with random local passwords' \
	  'make down           Stop containers (data is preserved)' \
	  'make reset          Stop containers and delete the PostgreSQL volume' \
	  'make ps             Show service state and health' \
	  'make logs           Follow logs' \
	  'make test           Run backend and frontend tests' \
	  'make e2e            Run Playwright scenarios against the running stack' \
	  'make build          Build production images' \
	  'make config         Validate the Compose configuration' \
	  'make demo-password  Print the demo password from .env'

env:
	@if [ -f .env ]; then \
	  echo '.env already exists (left unchanged)'; \
	else \
	  umask 077; \
	  rand() { openssl rand -hex 24 2>/dev/null || od -An -N24 -tx1 /dev/urandom | tr -d ' \n'; }; \
	  pg="$$(rand)"; mig="$$(rand)"; app="$$(rand)"; seed="$$(rand)"; \
	  awk -v pg="$$pg" -v mig="$$mig" -v app="$$app" -v seed="$$seed" ' \
	    /^POSTGRES_PASSWORD=/ { print "POSTGRES_PASSWORD=" pg; next } \
	    /^DB_MIGRATOR_PASSWORD=/ { print "DB_MIGRATOR_PASSWORD=" mig; next } \
	    /^DB_PASSWORD=/ { print "DB_PASSWORD=" app; next } \
	    /^SEED_PASSWORD=/ { print "SEED_PASSWORD=" seed; next } \
	    { print } \
	  ' .env.example > .env; \
	  chmod 600 .env; \
	  echo 'Created .env with random local passwords.'; \
	fi

up: env
	$(COMPOSE) up -d --build --wait --wait-timeout 120
	@set -a; . ./.env; set +a; \
	  printf '\nGadget Hub: http://localhost:%s\n' "$${APP_PORT:-8080}"; \
	  printf 'Demo login: %s\n' "$${SEED_USERNAME:-demo}"; \
	  printf 'Demo password: %s\n' "$${SEED_PASSWORD}"

down: env
	$(COMPOSE) down

restart: down up

ps: env
	$(COMPOSE) ps

logs: env
	$(COMPOSE) logs -f --tail=200

config: env
	$(COMPOSE) config --quiet

build: env
	$(COMPOSE) build

demo-password: env
	@set -a; . ./.env; set +a; printf '%s\n' "$${SEED_PASSWORD}"

test: backend-test frontend-test

backend-test:
	cd backend && go test ./...

frontend-test:
	cd frontend && npm test

e2e: env
	@set -a; . ./.env; set +a; \
	  cd frontend && GH_DEMO_USER="$${SEED_USERNAME:-demo}" \
	  GH_DEMO_PASSWORD="$${SEED_PASSWORD:?SEED_PASSWORD is required}" npx playwright test

reset: env
	$(COMPOSE) down -v --remove-orphans

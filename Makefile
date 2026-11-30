.PHONY: up setup test down logs fresh frontend-check backend-check

up:
	@test -f .env || cp .env.example .env
	docker compose up -d --build

setup:
	@test -f .env || cp .env.example .env
	docker compose up -d --build
	docker compose exec -T backend php bin/sync-env-key.php /workspace/.env
	docker compose up -d --force-recreate backend
	docker compose exec -T backend php artisan migrate --force
	docker compose exec -T backend php artisan db:seed --force
	docker compose exec -T backend php artisan config:clear
	@echo "Setup complete. Frontend: http://localhost:8080  API: http://localhost:8000  Mail: http://localhost:8025"

test:
	@test -f .env || cp .env.example .env
	docker compose up -d --build db redis backend
	docker compose exec -T backend php bin/sync-env-key.php /workspace/.env
	docker compose exec -T backend php bin/ensure-test-db.php
	docker compose exec -T backend ./vendor/bin/phpunit

backend-check:
	docker compose exec -T backend ./vendor/bin/phpunit

frontend-check:
	docker compose run --rm --no-deps frontend-tools run typecheck
	docker compose run --rm --no-deps frontend-tools run test
	docker compose run --rm --no-deps frontend-tools run build

fresh:
	docker compose exec -T backend php artisan migrate:fresh --force
	docker compose exec -T backend php artisan db:seed --force

logs:
	docker compose logs -f

down:
	docker compose down

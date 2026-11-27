default:
    @just --list

bootstrap:
    cd apps/portfolio && bun install
    cd apps/dashboard && flutter pub get
    go mod download

portfolio:
    cd apps/portfolio && bun dev

dashboard device="macos":
    cd apps/dashboard && flutter run -d {{device}} --dart-define=BACKEND_URL=http://127.0.0.1:8090

dashboard-release platform backend_url:
    cd apps/dashboard && flutter build {{platform}} --release --dart-define=BACKEND_URL={{backend_url}}

import-firebase project api_key:
    go run . import-firebase --project {{project}} --api-key {{api_key}} --dir pb_data

backend:
    go run . serve --dir pb_data

backend-superuser email password:
    go run . superuser upsert {{email}} {{password}} --dir pb_data

format:
    cd apps/portfolio && bun run format
    cd apps/dashboard && dart format lib test
    gofmt -w main.go migrations internal

test:
    cd apps/portfolio && bun test
    cd apps/dashboard && flutter test
    go test ./...

coverage:
    cd apps/portfolio && bun test --coverage
    cd apps/dashboard && flutter test --coverage
    go test -cover ./...

precommit-portfolio:
    cd apps/portfolio && bun run precommit

precommit-dashboard:
    cd apps/dashboard && dart format lib test test_integration && flutter analyze --fatal-infos && flutter test

precommit-backend:
    gofmt -w main.go migrations internal && go vet ./... && go test ./...

precommit: precommit-portfolio precommit-dashboard precommit-backend integration

integration:
    #!/usr/bin/env sh
    set -eu
    work="$(mktemp -d)"
    server=""
    trap 'if [ -n "$server" ]; then kill "$server"; fi; rm -rf "$work"' EXIT
    go build -o "$work/codeswot" .
    "$work/codeswot" superuser upsert owner@codeswot.test integration-password --dir "$work/pb_data" >/dev/null
    "$work/codeswot" serve --http=127.0.0.1:8095 --dir "$work/pb_data" >"$work/server.log" 2>&1 &
    server=$!
    attempts=0
    until curl -sf http://127.0.0.1:8095/api/health >/dev/null; do
        attempts=$((attempts + 1))
        if [ "$attempts" -gt 100 ]; then cat "$work/server.log"; exit 1; fi
        sleep 0.1
    done
    cd apps/dashboard && flutter test test_integration \
        --dart-define=BACKEND_URL=http://127.0.0.1:8095 \
        --dart-define=OWNER_EMAIL=owner@codeswot.test \
        --dart-define=OWNER_PASSWORD=integration-password

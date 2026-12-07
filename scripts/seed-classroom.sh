#!/usr/bin/env bash
# Seed the classroom of the sample community (see scripts/seed_classroom.py).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$ROOT/libresynergy.env"; set +a
SECRETS="$(cd "$ROOT" && realpath -m "${LS_SECRETS_DIR:-./secrets}")"
APP="${LS_LEARN_APP_CONTAINER:-${LS_PROJECT_NAME:-libresynergy}-app-1}"
SECRET="$(grep -E '^LS_OIDC_LEARN_SECRET=' "$SECRETS/auth-secrets.env" | cut -d= -f2- || true)"
docker cp "$ROOT/scripts/seed_classroom.py" "$APP:/home/frappe/frappe-bench/apps/lms/lms/ls_seed.py" >/dev/null
docker exec -e LS_BRAND_NAME="$LS_BRAND_NAME" -e LS_BASE_DOMAIN="$LS_BASE_DOMAIN" -e LS_AUTH="$LS_AUTH" -e LS_LEARN="$LS_LEARN" \
  -e LS_OIDC_LEARN_SECRET="$SECRET" "$APP" bash -c \
  "cd /home/frappe/frappe-bench && bench --site '$LS_LEARN' set-config host_name 'https://$LS_LEARN' >/dev/null && bench --site '$LS_LEARN' set-config allow_cors 'https://app.$LS_BASE_DOMAIN' >/dev/null && bench --site '$LS_LEARN' execute lms.ls_seed.run"

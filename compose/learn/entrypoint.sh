#!/usr/bin/env bash
# First boot: seed the (empty) sites volume, create the site, install the LMS.
# Every boot: refresh built assets + app list from the image, then serve.
set -euo pipefail
cd /home/frappe/frappe-bench
SITE="${FRAPPE_SITE_NAME:?FRAPPE_SITE_NAME not set}"
SEED=/home/frappe/sites-seed

[ -f sites/common_site_config.json ] && [ "$(wc -c < sites/common_site_config.json)" -gt 40 ] || cat > sites/common_site_config.json <<JSON
{
 "redis_cache": "redis://redis-cache:6379",
 "redis_queue": "redis://redis-queue:6379",
 "redis_socketio": "redis://redis-queue:6379",
 "socketio_port": 9000
}
JSON
cp -f "$SEED/apps.txt" "$SEED/apps.json" sites/ 2>/dev/null || true
rm -rf sites/assets && cp -a "$SEED/assets" sites/assets

if [ ! -f "sites/$SITE/site_config.json" ]; then
  bench new-site "$SITE" --admin-password "$ADMIN_PASSWORD" --db-type sqlite --force
fi
if ! bench --site "$SITE" list-apps 2>/dev/null | grep -q '^lms'; then
  bench --site "$SITE" install-app lms
fi
bench --site "$SITE" migrate >/dev/null 2>&1 || true
bench set-config -g developer_mode 0 2>/dev/null || true

# Production server (no werkzeug debugger on a public host); statics included
# because no nginx sits between the edge proxy and this container.
cd sites
exec ../env/bin/gunicorn -b 0.0.0.0:8000 -w 2 --threads 4 --worker-class gthread -t 120 \
  "frappe.app:application_with_statics()"

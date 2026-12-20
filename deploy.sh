#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/dashboard"

if [[ $(id -u) -eq 0 ]]; then
  runuser -u santry-dashboard -- npm ci --include=dev
  runuser -u santry-dashboard -- npm run build
  systemctl restart santry-dashboard.service
else
  printf '%s\n' 'Execute sudo ./deploy.sh.' >&2
  exit 1
fi

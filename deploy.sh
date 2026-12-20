#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/dashboard"

if [[ $(id -u) -eq 0 ]]; then
  if [[ -x ../runtime/bin/node ]]; then
    export PATH="$(realpath ../runtime/bin):$PATH"
  fi
  runuser -u santry-dashboard -- env "PATH=$PATH" "npm_config_cache=$PWD/.npm-cache" npm ci --include=dev
  runuser -u santry-dashboard -- env "PATH=$PATH" "npm_config_cache=$PWD/.npm-cache" npm run build
  install -m 0644 ../deploy/santry-dashboard.service /etc/systemd/system/santry-dashboard.service
  install -D -m 0755 ../deploy/collect-santry-ops.py /usr/local/libexec/santry-collect-ops
  install -m 0644 ../deploy/santry-ops.service ../deploy/santry-ops.timer /etc/systemd/system/
  systemctl daemon-reload
  systemctl enable --now santry-ops.timer
  systemctl start santry-ops.service
  systemctl restart santry-dashboard.service
else
  printf '%s\n' 'Execute sudo ./deploy.sh.' >&2
  exit 1
fi

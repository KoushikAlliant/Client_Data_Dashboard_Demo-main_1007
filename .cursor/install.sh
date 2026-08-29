#!/usr/bin/env bash
# Idempotent bootstrap for the Medicaid Analytics dashboard (FastAPI + React CRA).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

echo "==> Ensuring Python virtualenv support"
if ! python3 -m venv --help >/dev/null 2>&1 || ! python3 -c "import ensurepip" >/dev/null 2>&1; then
  sudo apt-get update -qq
  sudo apt-get install -y python3-venv
fi

echo "==> Creating/refreshing Python virtualenv (.venv)"
if [ ! -x ".venv/bin/python" ]; then
  rm -rf .venv
  python3 -m venv .venv
fi

echo "==> Installing backend dependencies"
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/pip install -r backend/requirements.txt

echo "==> Installing frontend dependencies"
if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

echo "==> Install complete"

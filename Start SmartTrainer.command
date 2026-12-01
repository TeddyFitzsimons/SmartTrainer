#!/bin/bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo 'Install Node.js 22 LTS (https://nodejs.org/) and try again.'
  read -r -p 'Press Enter to close.'; exit 1
fi
npm install
npm run setup
npm run dev -- --open

#!/bin/zsh
set -e
cd "${0:A:h}"
if [[ -x .threert/desktop/threert-hybrid ]]; then
  exec .threert/desktop/threert-hybrid --window --mode hybrid --live --shortcuts --size 1440x850@1
fi
export PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
exec npm run native

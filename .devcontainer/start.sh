#!/usr/bin/env bash
# Se ejecuta cada vez que el codespace arranca: compila e inicia la app en
# segundo plano. El registro queda en /tmp/katsu.log.
set -euo pipefail
cd "$(dirname "$0")/.."
nohup bash -c 'npm run build && exec npm start' > /tmp/katsu.log 2>&1 &
echo "Katsu se está compilando; estará en el puerto 3000 en 1-2 minutos (registro: /tmp/katsu.log)."

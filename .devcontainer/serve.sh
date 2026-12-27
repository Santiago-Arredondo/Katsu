#!/usr/bin/env bash
# Proceso principal del contenedor "app" (ver docker-compose.yml).
# Codespaces detiene los procesos que quedan en segundo plano al terminar los
# comandos de inicio, así que la app no se lanza desde ahí: corre aquí, como
# proceso principal, y vuelve a iniciarse cada vez que el codespace arranca.
set -uo pipefail
cd "$(dirname "$0")/.."
log=/tmp/katsu.log

echo "Esperando a que termine la instalación (postCreateCommand)…" > "$log"
until [ -f .devcontainer/credenciales.txt ] && [ -x node_modules/.bin/next ]; do sleep 5; done

echo "Compilando Katsu…" >> "$log"
runuser -u node -- bash -c 'npm run build && exec npm start' >> "$log" 2>&1
echo "Katsu se detuvo (código $?). Revisa este registro y reinicia el codespace." >> "$log"

# Si la app se detiene, el contenedor sigue vivo para poder revisarlo.
exec sleep infinity

#!/usr/bin/env bash
# Se ejecuta una vez, al crear el codespace.
set -euo pipefail
cd "$(dirname "$0")/.."

# Clave de sesión propia de este codespace.
if [ ! -f .env ]; then
  secret=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  printf 'SESSION_SECRET="%s"\n' "$secret" > .env
fi

npm ci
npx prisma migrate deploy

# Los usuarios de ejemplo se crean con una contraseña aleatoria: el repositorio
# es público y la contraseña de desarrollo aparece en el README.
credentials=.devcontainer/credenciales.txt
if [ ! -f "$credentials" ]; then
  password="Katsu-$(node -e "console.log(require('crypto').randomBytes(4).toString('hex'))")-$((RANDOM % 90 + 10))"
  SEED_PASSWORD="$password" npm run db:seed
  {
    echo "Usuarios de este codespace (contraseña para todos): $password"
    echo "admin@katsu.co · caja@katsu.co · mesero@katsu.co · cocina@katsu.co"
  } > "$credentials"
fi
echo
cat "$credentials"

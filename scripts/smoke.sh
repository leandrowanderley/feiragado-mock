#!/bin/sh
base=${BASE_URL:-http://localhost:3001/api/v1}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jar="$tmp/cookies"
falhas=0
novo="smoke-$$-$(date +%s)@exemplo.invalid"
senha=senha-ficticia-123

pedir() {
  esperado=$1 metodo=$2 rota=$3 corpo=$4
  set -- -s -o /dev/null -w '%{http_code}' -X "$metodo" -b "$jar" -c "$jar"
  [ -n "$corpo" ] && set -- "$@" -H 'Content-Type: application/json' --data "$corpo"
  status=$(curl "$@" "$base$rota")
  if [ "$status" = "$esperado" ]; then
    echo "ok    $status $metodo $rota"
  else
    echo "FALHA $status $metodo $rota (esperado $esperado)"
    falhas=$((falhas + 1))
  fi
}

credencial() { printf '{"email":"%s","senha":"%s"}' "$1" "$2"; }
cadastro() { printf '{"nome":"Smoke (fictício)","email":"%s","senha":"%s"}' "$1" "$2"; }

pedir 200 GET /saude
pedir 401 GET /eu
for papel in admin dono pecuarista; do
  pedir 200 POST /login "$(credencial "$papel@exemplo.invalid" $senha)"
  pedir 200 GET /eu
  pedir 204 POST /logout
  pedir 401 GET /eu
done
pedir 204 POST /logout
pedir 400 POST /login '{"email":'
pedir 400 POST /cadastro "$(cadastro "$novo" curta)"
pedir 201 POST /cadastro "$(cadastro "$novo" $senha)"
pedir 200 GET /eu
pedir 409 POST /cadastro "$(cadastro "$novo" $senha)"
pedir 204 DELETE /eu
pedir 401 GET /eu
pedir 401 DELETE /eu
pedir 401 POST /login "$(credencial "$novo" $senha)"
for _ in 1 2 3 4; do
  pedir 401 POST /login "$(credencial "$novo" $senha)"
done
pedir 429 POST /login "$(credencial "$novo" $senha)"
pedir 404 GET /nao-existe

echo "$falhas falha(s)"
[ "$falhas" -eq 0 ]

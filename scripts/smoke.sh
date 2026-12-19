#!/bin/sh
base=${BASE_URL:-http://localhost:3001/api/v1}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jar="$tmp/cookies"
falhas=0
novo="smoke-$$-$(date +%s)@exemplo.invalid"
senha=senha-ficticia-123

conferir() {
  if node -e 'const c = JSON.parse(require("fs").readFileSync(process.argv[1])); process.exit(eval(process.argv[2]) ? 0 : 1)' "$tmp/corpo" "$1" 2>/dev/null; then
    echo "ok    $1"
  else
    echo "FALHA $1"
    falhas=$((falhas + 1))
  fi
}

pedir() {
  esperado=$1 metodo=$2 rota=$3 corpo=$4
  set -- -s -D "$tmp/cabecalhos" -o "$tmp/corpo" -w '%{http_code}' -X "$metodo" -b "$jar" -c "$jar"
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
for conta in admin:admin:false dono:usuario:true pecuarista:usuario:false; do
  IFS=: read -r nome papel dono <<EOT
$conta
EOT
  pedir 200 POST /login "$(credencial "$nome@exemplo.invalid" $senha)"
  pedir 200 GET /eu
  conferir "c.papel === '$papel' && c.donoDeFeira === $dono"
  pedir 204 POST /logout
  pedir 401 GET /eu
done
pedir 204 POST /logout
pedir 400 POST /login '{"email":'
conferir "c.erro.codigo === 'dados_invalidos'"
pedir 400 POST /cadastro "$(cadastro "$novo" curta)"
pedir 201 POST /cadastro "$(cadastro "$novo" $senha)"
pedir 200 GET /eu
pedir 409 POST /cadastro "$(cadastro "$novo" $senha)"
conferir "c.erro.codigo === 'email_em_uso'"
for _ in 1 2 3 4; do
  pedir 409 POST /cadastro "$(cadastro "$novo" $senha)"
done
pedir 429 POST /cadastro "$(cadastro "$novo" $senha)"
conferir "c.erro.codigo === 'muitas_tentativas'"
pedir 204 DELETE /eu
pedir 401 GET /eu
pedir 401 DELETE /eu
pedir 401 POST /login "$(credencial "$novo" $senha)"
for _ in 1 2 3 4; do
  pedir 401 POST /login "$(credencial "$novo" $senha)"
done
pedir 429 POST /login "$(credencial "$novo" $senha)"
conferir "c.erro.codigo === 'muitas_tentativas'"
pedir 400 POST /cadastro "{\"nome\":\"   \",\"email\":\"espacos-$novo\",\"senha\":\"$senha\"}"
conferir "c.erro.codigo === 'dados_invalidos'"
# Tetos por IP: somam com as falhas e cadastros acima.
pedir 201 POST /cadastro "{\"nome\":\"  Smoke (fictício)  \",\"email\":\"ip1-$novo\",\"senha\":\"$senha\"}"
conferir "c.nome === 'Smoke (fictício)'"
for i in 2 3 4; do
  pedir 201 POST /cadastro "$(cadastro "ip$i-$novo" $senha)"
done
pedir 429 POST /cadastro "$(cadastro "ip5-$novo" $senha)"
conferir "c.erro.codigo === 'muitas_tentativas'"
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  pedir 401 POST /login "$(credencial "ip$i-x-$novo" $senha)"
done
pedir 429 POST /login "$(credencial "ip16-x-$novo" $senha)"
conferir "c.erro.codigo === 'muitas_tentativas'"
pedir 404 GET /nao-existe
conferir "c.erro.codigo === 'rota_nao_encontrada'"

sem_cache() {
  if grep -qi '^cache-control: no-store' "$tmp/cabecalhos"; then
    echo "ok    Cache-Control no-store"
  else
    echo "FALHA sem Cache-Control no-store"
    falhas=$((falhas + 1))
  fi
}

pedir 200 GET /tipos-animal
conferir "c.itens[0].slug === 'bovino' && c.total === 1 && c.pagina === 1 && c.porPagina === 20"
pedir 400 GET '/tipos-animal?porPagina=101'
conferir "c.erro.codigo === 'dados_invalidos'"
pedir 200 GET /telas/home
sem_cache
node "$(dirname "$0")/validar-tela.mjs" "$tmp/corpo" || falhas=$((falhas + 1))
pedir 404 GET /telas/nao_existe
sem_cache
conferir "c.erro.codigo === 'tela_nao_encontrada'"

echo "$falhas falha(s)"
[ "$falhas" -eq 0 ]

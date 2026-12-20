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

chamar() {
  esperado=$1 metodo=$2 rota=$3
  shift 3
  status=$(curl -s -D "$tmp/cabecalhos" -o "$tmp/corpo" -w '%{http_code}' -X "$metodo" -b "$jar" -c "$jar" "$@" "$base$rota")
  if [ "$status" = "$esperado" ]; then
    echo "ok    $status $metodo $rota"
  else
    echo "FALHA $status $metodo $rota (esperado $esperado)"
    falhas=$((falhas + 1))
  fi
}

pedir() {
  if [ -n "$4" ]; then
    chamar "$1" "$2" "$3" -H 'Content-Type: application/json' --data "$4"
  else
    chamar "$1" "$2" "$3"
  fi
}

campo() {
  node -e 'const c = JSON.parse(require("fs").readFileSync(process.argv[1])); console.log(eval(process.argv[2]))' "$tmp/corpo" "$1"
}

futura() {
  node -p "new Date(Date.now() + $1 * 864e5).toISOString().slice(0, 10)"
}

sem_cache() {
  if grep -qi '^cache-control: no-store' "$tmp/cabecalhos"; then
    echo "ok    Cache-Control no-store"
  else
    echo "FALHA sem Cache-Control no-store"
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
# M2: cidades, código de dono, feiras, datas, gerentes e fotos (dados fictícios do seed).
DEMA=DEMA-DEMA-2345
DONO_FEIRA=00000000-0000-4000-8000-000000000101
FEIRA_SERTAO=00000000-0000-4000-8000-000000000102
GERENTE=00000000-0000-4000-8000-000000000013
FOTO="$(dirname "$0")/../data/fotos/feira-agreste.jpg"
dados_novos='{"nome":"Feira do Teste (fictícia)","cidadeId":2704302,"endereco":"Curral fictício, s/n","horarioAbertura":"05:30","diaSemana":3}'
printf '%s' "$dados_novos" > "$tmp/dados.json"
printf '%s' '{"nome":"Feira do Teste (fictícia)","cidadeId":2704302,"endereco":"Curral fictício","horarioAbertura":"25:00"}' > "$tmp/dados-ruins.json"
printf 'isto nao e foto' > "$tmp/texto.txt"
head -c 4194305 /dev/zero > "$tmp/grande.jpg"

pedir 200 GET '/cidades?uf=AL&porPagina=2'
conferir "c.itens.length === 2 && c.total === 3 && c.itens[0].nome === 'Arapiraca'"
pedir 400 GET '/cidades?uf=al'
conferir "c.erro.codigo === 'dados_invalidos'"

pedir 404 POST /codigos-dono/validar '{"codigo":"NAO-EXISTE-0000"}'
conferir "c.erro.codigo === 'codigo_invalido'"
pedir 400 POST /codigos-dono/validar '{"codigo":"CURTO"}'
conferir "c.erro.codigo === 'dados_invalidos'"
pedir 204 POST /codigos-dono/validar "{\"codigo\":\"$DEMA\"}"
pedir 204 POST /codigos-dono/validar '{"codigo":"dema dema 2345"}'
pedir 401 POST /codigos-dono/resgatar "{\"codigo\":\"$DEMA\"}"
pedir 204 POST /logout
pedir 200 POST /login "$(credencial pecuarista@exemplo.invalid $senha)"
pedir 403 POST /admin/codigos-dono '{"observacao":"smoke"}'
pedir 204 POST /logout
pedir 200 POST /login "$(credencial admin@exemplo.invalid $senha)"
pedir 201 POST /admin/codigos-dono '{"observacao":"smoke"}'
conferir "/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c.codigo) && c.expiraEm.endsWith('Z')"
codigo_gerado=$(campo 'c.codigo')
pedir 204 POST /codigos-dono/validar "{\"codigo\":\"$codigo_gerado\"}"
pedir 200 POST /codigos-dono/resgatar "{\"codigo\":\"$codigo_gerado\"}"
conferir "c.donoDeFeira === true"
pedir 404 POST /codigos-dono/resgatar "{\"codigo\":\"$codigo_gerado\"}"
conferir "c.erro.codigo === 'codigo_invalido'"
pedir 204 POST /logout

pedir 200 POST /login "$(credencial dono@exemplo.invalid $senha)"
pedir 200 GET /minhas-feiras
conferir "c.total === 2 && c.itens.every((f) => f.papel === 'dono')"
pedir 200 GET "/feiras/$DONO_FEIRA/gestao"
conferir "c.diaSemana === 1 && c.datas.length >= 4 && c.datas.every((d) => d.data >= '2000-01-01')"
recorrente=$(campo "c.datas.find((d) => d.origem === 'recorrencia').id")
pedir 409 DELETE "/feiras/$DONO_FEIRA/datas/$recorrente"
conferir "c.erro.codigo === 'data_recorrente'"
chamar 201 POST /feiras -F "dados=<$tmp/dados.json;type=application/json" -F "capa=@$FOTO;type=image/jpeg"
conferir "c.uf === 'AL' && c.status === 'ativa' && c.capaUrl.startsWith('/api/v1/fotos/capas/')"
nova_feira=$(campo 'c.id')
chamar 400 POST /feiras -F "dados=<$tmp/dados.json;type=application/json" -F "capa=@$tmp/texto.txt;type=image/jpeg"
conferir "c.erro.codigo === 'foto_invalida'"
chamar 400 POST /feiras -F "dados=<$tmp/dados-ruins.json;type=application/json" -F "capa=@$FOTO;type=image/jpeg"
conferir "c.erro.codigo === 'dados_invalidos'"
chamar 413 POST /feiras -F "dados=<$tmp/dados.json;type=application/json" -F "capa=@$tmp/grande.jpg;type=image/jpeg"
conferir "c.erro.codigo === 'foto_grande'"
pedir 200 PUT "/feiras/$DONO_FEIRA" "$(printf '%s' '{"nome":"Feira do Agreste (fictícia)","cidadeId":2700300,"endereco":"Parque de Exposições Fictício, s/n","horarioAbertura":"06:00","descricao":"Feira fictícia para testes.","diaSemana":2}')"
conferir "c.diaSemana === 2 && c.datas.every((d) => d.origem !== 'recorrencia' || d.data !== '$recorrente')"
pedir 400 PUT "/feiras/$DONO_FEIRA" '{"nome":"Xy","cidadeId":2700300}'
conferir "c.erro.codigo === 'dados_invalidos'"
chamar 200 PUT "/feiras/$DONO_FEIRA/capa" -F "capa=@$FOTO;type=image/jpeg"
pedir 201 POST "/feiras/$FEIRA_SERTAO/datas" "{\"data\":\"$(futura 400)\"}"
calendario=$(campo 'c.id')
pedir 409 POST "/feiras/$FEIRA_SERTAO/datas" "{\"data\":\"$(futura 400)\"}"
conferir "c.erro.codigo === 'data_ja_existe'"
pedir 400 POST "/feiras/$FEIRA_SERTAO/datas" '{"data":"2020-01-01"}'
conferir "c.erro.codigo === 'dados_invalidos'"
pedir 200 PUT "/feiras/$FEIRA_SERTAO/datas/$calendario" '{"status":"cancelada","motivo":"chuva (fictício)"}'
conferir "c.status === 'cancelada' && c.motivoCancelamento === 'chuva (fictício)'"
pedir 204 DELETE "/feiras/$FEIRA_SERTAO/datas/$calendario"
pedir 404 DELETE "/feiras/$FEIRA_SERTAO/datas/$calendario"
conferir "c.erro.codigo === 'data_nao_encontrada'"
pedir 200 GET "/feiras/$FEIRA_SERTAO/gerentes"
conferir "c.itens.length === 2"
pedir 409 POST "/feiras/$FEIRA_SERTAO/gerentes" '{"email":"pecuarista@exemplo.invalid"}'
conferir "c.erro.codigo === 'gerente_ja_adicionado'"
pedir 400 POST "/feiras/$FEIRA_SERTAO/gerentes" '{"email":"dono@exemplo.invalid"}'
pedir 404 POST "/feiras/$FEIRA_SERTAO/gerentes" '{"email":"ninguem@exemplo.invalid"}'
conferir "c.erro.codigo === 'usuario_nao_encontrado'"
pedir 400 PUT "/feiras/$FEIRA_SERTAO/gerentes/$GERENTE" '{"editarFeira":true}'
pedir 200 PUT "/feiras/$FEIRA_SERTAO/gerentes/$GERENTE" '{"editarFeira":false,"datas":true,"convidar":false,"remover":false,"verLotes":true,"bloquearLotes":true}'
conferir "c.permissoes.editarFeira === false && c.permissoes.convidar === false"
pedir 204 POST /logout

pedir 200 POST /login "$(credencial pecuarista@exemplo.invalid $senha)"
pedir 200 GET /minhas-feiras
conferir "c.itens.length === 1 && c.itens[0].papel === 'gerente'"
chamar 403 POST /feiras -F "dados=<$tmp/dados.json;type=application/json" -F "capa=@$FOTO;type=image/jpeg"
pedir 404 GET "/feiras/$DONO_FEIRA/gestao"
pedir 403 PUT "/feiras/$FEIRA_SERTAO" "$(printf '%s' '{"nome":"Feira do Sertão (fictícia)","cidadeId":2708006,"endereco":"Curral Fictício, km 0","horarioAbertura":"07:00"}')"
pedir 201 POST "/feiras/$FEIRA_SERTAO/datas" "{\"data\":\"$(futura 420)\"}"
pedir 403 PUT "/feiras/$FEIRA_SERTAO/gerentes/$GERENTE" '{"editarFeira":true,"datas":true,"convidar":true,"remover":true,"verLotes":true,"bloquearLotes":true}'
pedir 204 DELETE "/feiras/$FEIRA_SERTAO/gerentes/$GERENTE"
pedir 404 GET "/feiras/$FEIRA_SERTAO/gestao"
pedir 204 POST /logout

pedir 200 POST /login "$(credencial dono@exemplo.invalid $senha)"
pedir 201 POST "/feiras/$FEIRA_SERTAO/gerentes" '{"email":"pecuarista@exemplo.invalid"}'
conferir "c.usuarioId === '$GERENTE' && c.permissoes.datas === true"
pedir 404 DELETE "/feiras/$nova_feira/gerentes/$GERENTE"
conferir "c.erro.codigo === 'gerente_nao_encontrado'"
pedir 204 DELETE "/feiras/$FEIRA_SERTAO/gerentes/$GERENTE"
pedir 204 POST /logout

pedir 200 GET /telas/home
conferir "c.tela.secoes.some((s) => s.tipo === 'prateleira_feiras' && s.dados.itens.some((i) => i.feiraId === '$DONO_FEIRA'))"
sem_cache
node "$(dirname "$0")/validar-tela.mjs" "$tmp/corpo" || falhas=$((falhas + 1))
pedir 200 GET "/telas/feira?feiraId=$DONO_FEIRA"
sem_cache
conferir "c.tela.secoes[0].tipo === 'cabecalho_feira'"
node "$(dirname "$0")/validar-tela.mjs" "$tmp/corpo" || falhas=$((falhas + 1))
pedir 400 GET /telas/feira
conferir "c.erro.codigo === 'dados_invalidos'"
pedir 404 GET /telas/feira?feiraId=00000000-0000-4000-8000-00000000ffff
conferir "c.erro.codigo === 'feira_nao_encontrada'"
pedir 401 GET "/feiras/$DONO_FEIRA/gestao"
pedir 401 POST "/feiras/$DONO_FEIRA/datas" '{"data":"2027-01-01"}'
pedir 200 GET /fotos/capas/feira-agreste.jpg
pedir 404 GET /fotos/capas/nao-existe.jpg
conferir "c.erro.codigo === 'foto_nao_encontrada'"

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

# feiragado-mock

API falsa do Feira Gado: mesmas rotas, campos e erros de ../feiragado-back/api, com fixtures fictícias. Serve para o app iOS andar sem o back.

## Rodar
npm install e npm run dev (porta 3001). Saúde: curl http://localhost:3001/api/v1/saude

## Comandos
- npm run dev: servidor com recarga
- npm run smoke: uma linha por rota com o status HTTP (servidor no ar)
- npm run conferir-contrato: compara rotas com o openapi.yaml

## Dados
Fixtures em data/*.json e fotos em data/fotos, tudo fictício. Escritas ficam em memória e somem ao reiniciar. Usuários de teste: data/usuarios.json.

# feiragado-mock

API falsa do Feira Gado: mesmas rotas, campos e erros de ../feiragado-back/api, com fixtures fictícias. Serve para o app iOS andar sem o back.

## Rodar
npm install e npm run dev (porta 3001). Saúde: curl http://localhost:3001/api/v1/saude

## Comandos
- npm run dev: servidor com recarga
- npm run smoke: uma linha por chamada com o status HTTP (servidor no ar)
- npm run conferir-contrato: compara rotas com o openapi.yaml

## Dados
Fixtures em data/*.json e fotos em data/fotos, tudo fictício. Escritas ficam em memória e somem ao reiniciar.

Usuários de teste (data/usuarios.json), todos com a senha senha-ficticia-123:

| E-mail | papel | donoDeFeira |
| --- | --- | --- |
| admin@exemplo.invalid | admin | false |
| dono@exemplo.invalid | usuario | true |
| pecuarista@exemplo.invalid | usuario | false |

## Diferenças para o back
- GET /tipos-animal e GET /telas/{tela} ainda não existem (FG-018). conferir-contrato os lista como pendentes.
- Senhas das fixtures em texto puro e sessões em memória.
- Cookie sem Secure, porque o mock só roda local.
- Limite de tentativas (429): 5 falhas em 15 minutos por IP e e-mail, no login (401) e no cadastro (409).

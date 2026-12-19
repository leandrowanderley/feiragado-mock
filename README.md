# feiragado-mock

API falsa do Feira Gado: mesmas rotas, campos e erros de ../feiragado-back/api, com fixtures fictícias. Serve para o app iOS andar sem o back.

## Rodar
npm install e npm run dev (porta 3001). Saúde: curl http://localhost:3001/api/v1/saude

## Comandos
- npm run dev: servidor com recarga
- npm run smoke: uma linha por chamada com o status HTTP (servidor no ar)
- npm run conferir-contrato: compara rotas com o openapi.yaml (CONTRATO=caminho usa outro arquivo)

O smoke também valida a home contra o esquema SDUI e o exemplo de ../feiragado-back/api/sdui (SDUI=pasta usa outra).

O mock escuta só em 127.0.0.1.

## Dados
Fixtures em data/*.json e fotos em data/fotos, tudo fictício. Escritas ficam em memória e somem ao reiniciar.

Usuários de teste (data/usuarios.json), todos com a senha senha-ficticia-123:

| E-mail | papel | donoDeFeira |
| --- | --- | --- |
| admin@exemplo.invalid | admin | false |
| dono@exemplo.invalid | usuario | true |
| pecuarista@exemplo.invalid | usuario | false |

## Diferenças para o back
- A home é a v1 do M1: com feiras em data/feiras.json (hoje vazio) só o componente vazio sai; as prateleiras ainda não são montadas (FG-050).
- Senhas das fixtures em texto puro e sessões em memória.
- Cookie sem Secure, porque o mock só roda local.
- Limite de tentativas (429): 5 falhas em 15 minutos por IP e e-mail, no login (401) e no cadastro (409).

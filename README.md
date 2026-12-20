# feiragado-mock

API falsa do Feira Gado: mesmas rotas, campos e erros de ../feiragado-back/api, com fixtures fictícias. Serve para o app iOS andar sem o back.

## Rodar
npm install e npm run dev (porta 3001). Saúde: curl http://localhost:3001/api/v1/saude

## Comandos
- npm run dev: servidor com recarga
- npm run smoke: uma linha por chamada com o status HTTP (servidor no ar)
- npm run conferir-contrato: compara rotas com o openapi.yaml (CONTRATO=caminho usa outro arquivo)

O smoke também valida a home e a tela da feira contra o esquema SDUI e os exemplos de ../feiragado-back/api/sdui (SDUI=pasta usa outra).

O mock escuta só em 127.0.0.1.

## Dados
Fixtures em data/*.json e fotos em data/fotos, tudo fictício. Escritas ficam em memória e somem ao reiniciar.

- data/usuarios.json: usuários de teste, todos com a senha senha-ficticia-123.
- data/feiras.json: as duas feiras do seed do banco (ids ...0101 e ...0102, dono ...0012). A 0101 tem dia fixo (segunda) e a 0102 só calendário, com o pecuarista ...0013 como gerente sem permissão de editar a feira. As datas são calculadas a partir de hoje na subida.
- data/codigosDono.json: código DEMA-DEMA-2345 (fictício, não usado). Códigos gerados pelo admin valem 7 dias e ficam só em memória.
- data/cidades.json: três cidades de AL com o código IBGE do seed.
- data/fotos: duas capas de placeholder (feira-agreste.jpg e feira-sertao.jpg), JPEG gerados só para teste.

| E-mail | papel | donoDeFeira |
| --- | --- | --- |
| admin@exemplo.invalid | admin | false |
| dono@exemplo.invalid | usuario | true |
| pecuarista@exemplo.invalid | usuario | false |

## Limite de tentativas (429)
Igual ao back, em 15 minutos: 5 falhas por IP e e-mail no login (401) e no cadastro (409); por IP, 20 falhas no login e 10 tentativas de cadastro (contam as que criam conta). Código de dono: 5 erradas por IP e por conta (validar e resgatar dividem o limite). Reiniciar o mock zera.

O smoke gasta os tetos por IP: rode com o mock recém-iniciado.

## Permissões das feiras
Sem sessão, 401. Quem não é dono nem gerente da feira recebe 404 feira_nao_encontrada. Gerente sem a permissão recebe 403 sem_permissao. Só o dono configura gerentes; o gerente só sai da feira por conta própria.

## Diferenças para o back
- Multipart (criar feira e trocar capa) lido sem biblioteca, com limite de 5 MB no corpo; capa acima de 4 MB responde 413 foto_grande.
- Cidades são nomes e códigos IBGE reais do seed (dados públicos de referência, não pessoais).
- A tela da feira não traz lotes: o M3 ainda não existe, então sai o componente vazio.
- Senhas das fixtures em texto puro e sessões em memória.
- Cookie sem Secure, porque o mock só roda local.
- Feira com id fora do formato uuid responde 404, não 400.

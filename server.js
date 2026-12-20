import express from 'express'
import { ErroApi, erros } from './src/erros.js'
import { rotas } from './src/rotas/index.js'
import { lerSessao } from './src/sessao.js'

const porta = Number(process.env.PORT) || 3001
const app = express()
app.disable('x-powered-by')

const api = express.Router()
api.use(express.json())
api.use(lerSessao)
for (const { metodo, caminho, tratar } of rotas) api[metodo](caminho, ...[tratar].flat())

app.use('/api/v1', api)
app.use((req, res, next) => next(erros.rotaNaoEncontrada()))
app.use((erro, req, res, next) => {
  let resposta = erro
  if (erro.type === 'entity.too.large') {
    resposta = req.is('multipart/form-data') ? erros.fotoGrande() : erros.dadosInvalidos('Corpo grande demais.')
  } else if (!(erro instanceof ErroApi)) {
    if (erro.status >= 400 && erro.status < 500) resposta = erros.dadosInvalidos('Corpo inválido.')
    else {
      console.error(erro)
      resposta = erros.interno()
    }
  }
  res.status(resposta.status).json({ erro: { codigo: resposta.codigo, mensagem: resposta.message } })
})

app.listen(porta, '127.0.0.1', (erro) => {
  if (erro) throw erro
  console.log(`Mock do Feira Gado em http://localhost:${porta}/api/v1`)
})

import { tiposAnimal } from '../dados.js'
import { erros } from '../erros.js'
import { feiraPorId, feirasVisiveis } from '../feiras.js'
import { montarFeira } from '../telas/feira.js'
import { montarHome } from '../telas/home.js'
import { lerInteiro } from '../validacao.js'

const VERSAO = 1

function feiraDaConsulta(req) {
  const id = req.query.feiraId
  if (typeof id !== 'string' || id === '') throw erros.dadosInvalidos('Informe a feira.')
  const feira = feiraPorId(id)
  if (!feira || feira.status !== 'ativa') throw erros.feiraNaoEncontrada()
  return feira
}

const montadores = new Map([
  ['home', () => montarHome({ tiposAnimal, feiras: feirasVisiveis() })],
  ['feira', (req) => montarFeira(feiraDaConsulta(req))]
])

const daquiAUmaHora = () => new Date(Date.now() + 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z')

function obterTela(req, res) {
  res.set('Cache-Control', 'no-store')
  const { tela } = req.params
  if (!/^[a-z_]+$/.test(tela)) throw erros.dadosInvalidos('Nome de tela inválido.')
  const versaoDoApp = lerInteiro(req.get('X-Esquema-Versao'), 'X-Esquema-Versao', { padrao: VERSAO, min: 0 })
  const montar = montadores.get(tela)
  if (!montar) throw erros.telaNaoEncontrada()
  const montada = montar(req)
  if (versaoDoApp < VERSAO) montada.secoes = []
  res.json({ versaoEsquema: VERSAO, tela: montada, cacheAte: daquiAUmaHora() })
}

export const telas = [{ metodo: 'get', caminho: '/telas/:tela', tratar: obterTela }]

import { feiras, tiposAnimal } from '../dados.js'
import { erros } from '../erros.js'
import { montarHome } from '../telas/home.js'
import { lerInteiro } from '../validacao.js'

const VERSAO = 1
const montadores = new Map([['home', () => montarHome({ tiposAnimal, feiras })]])

const daquiAUmaHora = () => new Date(Date.now() + 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z')

function obterTela(req, res) {
  res.set('Cache-Control', 'no-store')
  const { tela } = req.params
  if (!/^[a-z_]+$/.test(tela)) throw erros.dadosInvalidos('Nome de tela inválido.')
  const versaoDoApp = lerInteiro(req.get('X-Esquema-Versao'), 'X-Esquema-Versao', { padrao: VERSAO, min: 0 })
  const montar = montadores.get(tela)
  if (!montar) throw erros.telaNaoEncontrada()
  const montada = montar()
  if (versaoDoApp < VERSAO) montada.secoes = []
  res.json({ versaoEsquema: VERSAO, tela: montada, cacheAte: daquiAUmaHora() })
}

export const telas = [{ metodo: 'get', caminho: '/telas/:tela', tratar: obterTela }]

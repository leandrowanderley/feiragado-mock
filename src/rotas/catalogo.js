import { tiposAnimal } from '../dados.js'
import { erros } from '../erros.js'
import { cidades } from '../feiras.js'
import { lerInteiro } from '../validacao.js'

function listarTiposAnimal(req, res) {
  const pagina = lerInteiro(req.query.pagina, 'pagina', { padrao: 1, min: 1 })
  const porPagina = lerInteiro(req.query.porPagina, 'porPagina', { padrao: 20, min: 1, max: 100 })
  const inicio = (pagina - 1) * porPagina
  res.json({
    itens: tiposAnimal.slice(inicio, inicio + porPagina),
    total: tiposAnimal.length,
    pagina,
    porPagina
  })
}

function listarCidades(req, res) {
  const { uf } = req.query
  if (uf !== undefined && !/^[A-Z]{2}$/.test(uf)) throw erros.dadosInvalidos('UF inválida.')
  const pagina = lerInteiro(req.query.pagina, 'pagina', { padrao: 1, min: 1 })
  const porPagina = lerInteiro(req.query.porPagina, 'porPagina', { padrao: 200, min: 1, max: 200 })
  const filtradas = cidades
    .filter((c) => uf === undefined || c.uf === uf)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const inicio = (pagina - 1) * porPagina
  res.json({ itens: filtradas.slice(inicio, inicio + porPagina), total: filtradas.length, pagina, porPagina })
}

export const catalogo = [
  { metodo: 'get', caminho: '/tipos-animal', tratar: listarTiposAnimal },
  { metodo: 'get', caminho: '/cidades', tratar: listarCidades }
]

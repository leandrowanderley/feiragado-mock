import { tiposAnimal } from '../dados.js'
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

export const catalogo = [{ metodo: 'get', caminho: '/tipos-animal', tratar: listarTiposAnimal }]

import { erros } from '../erros.js'
import { obterFoto } from '../feiras.js'

const ARQUIVO = /^[a-z0-9-]+\.(jpg|png)$/

function obterCapa(req, res) {
  const { arquivo } = req.params
  const foto = ARQUIVO.test(arquivo) ? obterFoto(arquivo) : undefined
  if (!foto) throw erros.fotoNaoEncontrada()
  res.type(foto.tipo).send(foto.bytes)
}

export const fotos = [{ metodo: 'get', caminho: '/fotos/capas/:arquivo', tratar: obterCapa }]

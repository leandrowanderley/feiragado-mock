import { usuarioPublico } from '../dados.js'
import { erros } from '../erros.js'
import { buscarCodigo, gerarCodigo, marcarUsado } from '../codigos.js'
import { conferirLimite, registrarFalha } from '../limite.js'
import { exigirUsuario } from '../sessao.js'
import { validarCodigo } from '../validacao.js'

function validar(req, res) {
  const codigo = validarCodigo(req.body)
  const chave = `codigo ${req.ip}`
  conferirLimite(chave)
  if (!buscarCodigo(codigo)) {
    registrarFalha(chave)
    throw erros.codigoInvalido()
  }
  res.status(204).end()
}

function resgatar(req, res) {
  const usuario = exigirUsuario(req)
  const codigo = validarCodigo(req.body)
  const chaves = [`codigo ${req.ip}`, `codigo conta ${usuario.id}`]
  for (const chave of chaves) conferirLimite(chave)
  const registro = buscarCodigo(codigo)
  if (!registro) {
    for (const chave of chaves) registrarFalha(chave)
    throw erros.codigoInvalido()
  }
  marcarUsado(registro, usuario.id)
  usuario.donoDeFeira = true
  res.json(usuarioPublico(usuario))
}

function gerar(req, res) {
  const usuario = exigirUsuario(req)
  if (usuario.papel !== 'admin') throw erros.semPermissao()
  const observacao = req.body?.observacao
  if (observacao !== undefined && (typeof observacao !== 'string' || [...observacao].length > 200)) {
    throw erros.dadosInvalidos('A observação passa de 200 caracteres.')
  }
  res.status(201).json(gerarCodigo(observacao))
}

export const dono = [
  { metodo: 'post', caminho: '/codigos-dono/validar', tratar: validar },
  { metodo: 'post', caminho: '/codigos-dono/resgatar', tratar: resgatar },
  { metodo: 'post', caminho: '/admin/codigos-dono', tratar: gerar }
]

import { randomBytes } from 'node:crypto'
import { usuarioPorId } from './dados.js'
import { erros } from './erros.js'

const COOKIE = 'feiragado_sessao'
const DURACAO_MS = 30 * 24 * 60 * 60 * 1000
const OPCOES = { httpOnly: true, sameSite: 'lax', path: '/' }

const sessoes = new Map()

function tokenDoCookie(req) {
  for (const par of (req.headers.cookie ?? '').split(';')) {
    const [nome, ...valor] = par.trim().split('=')
    if (nome === COOKIE) return valor.join('=')
  }
  return null
}

export function lerSessao(req, res, next) {
  req.token = tokenDoCookie(req)
  const sessao = sessoes.get(req.token)
  if (sessao && sessao.expiraEm > Date.now()) req.usuario = usuarioPorId(sessao.usuarioId)
  next()
}

export function exigirUsuario(req) {
  if (!req.usuario) throw erros.naoAutenticado()
  return req.usuario
}

export function abrirSessao(res, usuarioId) {
  const token = randomBytes(32).toString('base64url')
  sessoes.set(token, { usuarioId, expiraEm: Date.now() + DURACAO_MS })
  res.cookie(COOKIE, token, { ...OPCOES, maxAge: DURACAO_MS })
}

export function fecharSessao(req, res) {
  sessoes.delete(req.token)
  res.clearCookie(COOKIE, OPCOES)
}

export function fecharSessoesDoUsuario(usuarioId) {
  for (const [token, sessao] of sessoes) {
    if (sessao.usuarioId === usuarioId) sessoes.delete(token)
  }
}

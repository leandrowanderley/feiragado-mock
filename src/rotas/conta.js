import { apagarUsuario, criarUsuario, usuarioPorEmail, usuarioPublico } from '../dados.js'
import { erros } from '../erros.js'
import {
  MAXIMO_CADASTRO_IP,
  MAXIMO_LOGIN_IP,
  conferirLimite,
  limparFalhas,
  registrarFalha
} from '../limite.js'
import { abrirSessao, exigirUsuario, fecharSessao, fecharSessoesDoUsuario } from '../sessao.js'
import { validarCadastro, validarLogin } from '../validacao.js'

function cadastrar(req, res) {
  const dados = validarCadastro(req.body)
  const chaveIp = `cadastro ${req.ip}`
  const chave = `${chaveIp} ${dados.email}`
  conferirLimite(chaveIp, MAXIMO_CADASTRO_IP)
  conferirLimite(chave)
  registrarFalha(chaveIp)
  if (usuarioPorEmail(dados.email)) {
    registrarFalha(chave)
    throw erros.emailEmUso()
  }
  const usuario = criarUsuario(dados)
  abrirSessao(res, usuario.id)
  res.status(201).json(usuarioPublico(usuario))
}

function entrar(req, res) {
  const { email, senha } = validarLogin(req.body)
  const chaveIp = `login ${req.ip}`
  const chave = `${chaveIp} ${email}`
  conferirLimite(chaveIp, MAXIMO_LOGIN_IP)
  conferirLimite(chave)
  const usuario = usuarioPorEmail(email)
  if (!usuario || usuario.senha !== senha) {
    registrarFalha(chaveIp)
    registrarFalha(chave)
    throw erros.credenciaisInvalidas()
  }
  limparFalhas(chave)
  abrirSessao(res, usuario.id)
  res.json(usuarioPublico(usuario))
}

function sair(req, res) {
  fecharSessao(req, res)
  res.status(204).end()
}

function sessaoAtual(req, res) {
  res.json(usuarioPublico(exigirUsuario(req)))
}

function excluirConta(req, res) {
  const usuario = exigirUsuario(req)
  apagarUsuario(usuario.id)
  fecharSessoesDoUsuario(usuario.id)
  fecharSessao(req, res)
  res.status(204).end()
}

export const conta = [
  { metodo: 'post', caminho: '/cadastro', tratar: cadastrar },
  { metodo: 'post', caminho: '/login', tratar: entrar },
  { metodo: 'post', caminho: '/logout', tratar: sair },
  { metodo: 'get', caminho: '/eu', tratar: sessaoAtual },
  { metodo: 'delete', caminho: '/eu', tratar: excluirConta }
]

import express from 'express'
import { usuarioPorEmail } from '../dados.js'
import { hoje } from '../datas.js'
import { erros } from '../erros.js'
import * as loja from '../feiras.js'
import { TODAS_PERMISSOES } from '../feiras.js'
import { lerPartes } from '../multipart.js'
import { exigirUsuario } from '../sessao.js'
import { validarDataFutura, validarEmail, validarFeiraDados, validarPermissoes, validarSituacao } from '../validacao.js'

const TAMANHO_MAXIMO_FOTO = 4 * 1024 * 1024
const PORPAGINA = 20
const multipart = express.raw({ type: 'multipart/form-data', limit: '5mb' })

function feiraDoGestor(req) {
  const usuario = exigirUsuario(req)
  const feira = loja.feiraPorId(req.params.feiraId)
  if (!feira || !loja.papelDe(feira, usuario)) throw erros.feiraNaoEncontrada()
  return { usuario, feira }
}

function exigir(feira, usuario, permissao) {
  if (!(loja.permissoesDe(feira, usuario) ?? {})[permissao]) throw erros.semPermissao()
}

function dataDaFeira(feira, dataId) {
  const data = feira.datas.find((d) => d.id === dataId)
  if (!data) throw erros.dataNaoEncontrada()
  return data
}

function lerCapa(partes) {
  const parte = partes.capa
  if (!parte) throw erros.dadosInvalidos('Envie a foto de capa.')
  if (parte.conteudo.length > TAMANHO_MAXIMO_FOTO) throw erros.fotoGrande()
  const tipo = loja.tipoDaImagem(parte.conteudo)
  if (!tipo) throw erros.fotoInvalida()
  return { bytes: parte.conteudo, ...tipo }
}

function lerDados(partes) {
  try {
    return JSON.parse(partes.dados?.conteudo.toString('utf8') ?? '')
  } catch {
    throw erros.dadosInvalidos('Informe os dados da feira.')
  }
}

function minhasFeiras(req, res) {
  const usuario = exigirUsuario(req)
  const itens = loja.listarFeiras().filter((f) => loja.papelDe(f, usuario)).map((f) => loja.resumo(f, usuario))
  res.json({ itens, total: itens.length, pagina: 1, porPagina: PORPAGINA })
}

function criarFeira(req, res) {
  const usuario = exigirUsuario(req)
  if (!usuario.donoDeFeira) throw erros.semPermissao()
  const partes = lerPartes(req)
  const capa = lerCapa(partes)
  const dados = validarFeiraDados(lerDados(partes), loja.cidadeExiste)
  const feira = loja.criarFeira(usuario.id, dados, capa)
  res.status(201).json(loja.gestao(feira, usuario))
}

function editarFeira(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'editarFeira')
  const dados = validarFeiraDados(req.body, loja.cidadeExiste)
  const mudouDia = dados.diaSemana !== feira.dados.diaSemana
  if (mudouDia) exigir(feira, usuario, 'datas')
  loja.editarFeira(feira, dados, mudouDia)
  res.json(loja.gestao(feira, usuario))
}

function trocarCapa(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'editarFeira')
  loja.trocarCapa(feira, lerCapa(lerPartes(req)))
  res.json(loja.gestao(feira, usuario))
}

function obterGestao(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  res.json(loja.gestao(feira, usuario))
}

function marcarData(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'datas')
  const data = validarDataFutura(req.body?.data)
  if (feira.datas.some((d) => d.data === data)) throw erros.dataJaExiste()
  res.status(201).json(loja.marcarData(feira, data))
}

function mudarSituacao(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'datas')
  const data = dataDaFeira(feira, req.params.dataId)
  const { status, motivo } = validarSituacao(req.body)
  if (data.data < hoje()) throw erros.dataPassada()
  loja.mudarSituacao(data, status, motivo)
  res.json(data)
}

function apagarData(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'datas')
  const data = dataDaFeira(feira, req.params.dataId)
  if (data.data < hoje()) throw erros.dataPassada()
  if (data.origem === 'recorrencia') throw erros.dataRecorrente()
  loja.apagarData(feira, data)
  res.status(204).end()
}

function listarGerentes(req, res) {
  const { feira } = feiraDoGestor(req)
  const itens = loja.listaGerentes(feira)
  res.json({ itens, total: itens.length, pagina: 1, porPagina: PORPAGINA })
}

function adicionarGerente(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  exigir(feira, usuario, 'convidar')
  const email = validarEmail(req.body)
  const alvo = usuarioPorEmail(email)
  if (alvo?.id === feira.donoId) throw erros.dadosInvalidos('O dono já administra a feira.')
  if (!alvo) throw erros.usuarioNaoEncontrado()
  if (loja.temGerente(feira, alvo.id)) throw erros.gerenteJaAdicionado()
  loja.definirGerente(feira, alvo.id, { ...TODAS_PERMISSOES })
  res.status(201).json(loja.gerenteDaFeira(feira, alvo.id))
}

function configurarGerente(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  if (usuario.id !== feira.donoId) throw erros.semPermissao()
  const { usuarioId } = req.params
  if (!loja.temGerente(feira, usuarioId)) throw erros.gerenteNaoEncontrado()
  loja.definirGerente(feira, usuarioId, validarPermissoes(req.body))
  res.json(loja.gerenteDaFeira(feira, usuarioId))
}

function removerGerente(req, res) {
  const { usuario, feira } = feiraDoGestor(req)
  const { usuarioId } = req.params
  if (usuario.id !== feira.donoId && usuario.id !== usuarioId) throw erros.semPermissao()
  if (!loja.temGerente(feira, usuarioId)) throw erros.gerenteNaoEncontrado()
  loja.removerGerente(feira, usuarioId)
  res.status(204).end()
}

export const feiras = [
  { metodo: 'get', caminho: '/minhas-feiras', tratar: minhasFeiras },
  { metodo: 'post', caminho: '/feiras', tratar: [multipart, criarFeira] },
  { metodo: 'put', caminho: '/feiras/:feiraId', tratar: editarFeira },
  { metodo: 'put', caminho: '/feiras/:feiraId/capa', tratar: [multipart, trocarCapa] },
  { metodo: 'get', caminho: '/feiras/:feiraId/gestao', tratar: obterGestao },
  { metodo: 'post', caminho: '/feiras/:feiraId/datas', tratar: marcarData },
  { metodo: 'put', caminho: '/feiras/:feiraId/datas/:dataId', tratar: mudarSituacao },
  { metodo: 'delete', caminho: '/feiras/:feiraId/datas/:dataId', tratar: apagarData },
  { metodo: 'get', caminho: '/feiras/:feiraId/gerentes', tratar: listarGerentes },
  { metodo: 'post', caminho: '/feiras/:feiraId/gerentes', tratar: adicionarGerente },
  { metodo: 'put', caminho: '/feiras/:feiraId/gerentes/:usuarioId', tratar: configurarGerente },
  { metodo: 'delete', caminho: '/feiras/:feiraId/gerentes/:usuarioId', tratar: removerGerente }
]

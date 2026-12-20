import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { usuarioPorId } from './dados.js'
import { diaSemanaISO, hoje, somarDias } from './datas.js'

const caminho = (parte) => new URL(`../data/${parte}`, import.meta.url)
const ler = (nome) => JSON.parse(readFileSync(caminho(`${nome}.json`), 'utf8'))
const ASSINATURA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export const TODAS_PERMISSOES = {
  editarFeira: true,
  datas: true,
  convidar: true,
  remover: true,
  verLotes: true,
  bloquearLotes: true
}

export const cidades = ler('cidades')
const feiras = new Map()
const fotos = new Map()

export function tipoDaImagem(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { tipo: 'image/jpeg', ext: 'jpg' }
  if (bytes.subarray(0, 8).equals(ASSINATURA_PNG)) return { tipo: 'image/png', ext: 'png' }
  return null
}

for (const arquivo of readdirSync(caminho('fotos/'))) {
  const bytes = readFileSync(caminho(`fotos/${arquivo}`))
  fotos.set(arquivo, { bytes, tipo: tipoDaImagem(bytes).tipo })
}

const novaData = (data, origem) => ({ id: randomUUID(), data, origem, status: 'agendada', motivoCancelamento: null })

for (const s of ler('feiras')) {
  feiras.set(s.id, {
    id: s.id,
    donoId: s.donoId,
    slug: s.slug,
    status: s.status,
    capaArquivo: s.capaArquivo,
    gerentes: new Map(s.gerentes.map((g) => [g.usuarioId, g.permissoes])),
    datas: s.datasCalendario.map((dias) => novaData(somarDias(hoje(), dias), 'calendario')),
    dados: s.dados
  })
}

export const feiraPorId = (id) => feiras.get(id)
export const listarFeiras = () => [...feiras.values()]
export const obterFoto = (arquivo) => fotos.get(arquivo)
export const cidadePorId = (id) => cidades.find((c) => c.id === id)
export const cidadeExiste = (id) => Boolean(cidadePorId(id))
export const temGerente = (feira, usuarioId) => feira.gerentes.has(usuarioId)

export function papelDe(feira, usuario) {
  if (!usuario) return null
  if (feira.donoId === usuario.id) return 'dono'
  return temGerente(feira, usuario.id) ? 'gerente' : null
}

export function permissoesDe(feira, usuario) {
  const papel = papelDe(feira, usuario)
  if (papel === 'dono') return TODAS_PERMISSOES
  return papel === 'gerente' ? feira.gerentes.get(usuario.id) : null
}

function garantirRecorrencia(feira) {
  const dia = feira.dados.diaSemana
  if (dia === null || feira.status !== 'ativa') return
  const h = hoje()
  for (let n = 0; n < 4; n++) {
    const data = somarDias(h, ((dia - diaSemanaISO(h) + 7) % 7) + 7 * n)
    if (!feira.datas.some((d) => d.data === data)) feira.datas.push(novaData(data, 'recorrencia'))
  }
}

export function datasVigentes(feira) {
  garantirRecorrencia(feira)
  const h = hoje()
  return feira.datas.filter((d) => d.data >= h).sort((a, b) => a.data.localeCompare(b.data))
}

function base(feira) {
  const cidade = cidadePorId(feira.dados.cidadeId)
  const agendada = datasVigentes(feira).find((d) => d.status === 'agendada')
  return {
    id: feira.id,
    nome: feira.dados.nome,
    cidade: cidade.nome,
    uf: cidade.uf,
    capaUrl: `/api/v1/fotos/capas/${feira.capaArquivo}`,
    status: feira.status,
    proximaData: agendada?.data ?? null
  }
}

export function resumo(feira, usuario) {
  return { ...base(feira), papel: papelDe(feira, usuario), permissoes: permissoesDe(feira, usuario) }
}

export function gestao(feira, usuario) {
  return { ...resumo(feira, usuario), ...feira.dados, datas: datasVigentes(feira) }
}

export function vitrine(feira) {
  const { id, nome, cidade, uf, capaUrl, proximaData } = base(feira)
  return { feiraId: id, nome, cidade, uf, capaUrl, proximaData }
}

export const feirasVisiveis = () => listarFeiras().filter((f) => f.status === 'ativa').map(vitrine)

export function publico(feira) {
  const { id, nome, cidade, uf, capaUrl } = base(feira)
  const { endereco, horarioAbertura, descricao, comoChegar, estrutura, regrasTaxas, documentosExigidos } = feira.dados
  return {
    id,
    nome,
    cidade,
    uf,
    capaUrl,
    endereco,
    horarioAbertura,
    descricao,
    comoChegar,
    estrutura,
    regrasTaxas,
    documentosExigidos,
    datas: datasVigentes(feira)
  }
}

export function gerenteDaFeira(feira, usuarioId) {
  const permissoes = feira.gerentes.get(usuarioId)
  return permissoes && { usuarioId, nome: usuarioPorId(usuarioId)?.nome ?? '', permissoes }
}

export function listaGerentes(feira) {
  const dono = usuarioPorId(feira.donoId)
  const gerentes = [...feira.gerentes.keys()].map((id) => gerenteDaFeira(feira, id))
  return [{ usuarioId: feira.donoId, nome: dono.nome, permissoes: TODAS_PERMISSOES }, ...gerentes]
}

function slugUnico(nome) {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140) || 'feira'
  let slug = base
  for (let n = 2; listarFeiras().some((f) => f.slug === slug); n++) slug = `${base}-${n}`
  return slug
}

function guardarFoto(slug, { bytes, tipo, ext }) {
  const arquivo = `${slug}-${randomBytes(4).toString('hex')}.${ext}`
  fotos.set(arquivo, { bytes, tipo })
  return arquivo
}

export function criarFeira(donoId, dados, capa) {
  const slug = slugUnico(dados.nome)
  const feira = { id: randomUUID(), donoId, slug, status: 'ativa', capaArquivo: guardarFoto(slug, capa), gerentes: new Map(), datas: [], dados }
  feiras.set(feira.id, feira)
  garantirRecorrencia(feira)
  return feira
}

export function editarFeira(feira, dados, mudouDia) {
  feira.dados = dados
  if (mudouDia) {
    feira.datas = feira.datas.filter((d) => !(d.origem === 'recorrencia' && d.status === 'agendada' && d.data >= hoje()))
  }
  garantirRecorrencia(feira)
}

export function trocarCapa(feira, capa) {
  feira.capaArquivo = guardarFoto(feira.slug, capa)
}

export const marcarData = (feira, data) => {
  const nova = novaData(data, 'calendario')
  feira.datas.push(nova)
  return nova
}

export function mudarSituacao(data, status, motivo) {
  data.status = status
  data.motivoCancelamento = status === 'cancelada' ? motivo : null
}

export const apagarData = (feira, data) => {
  feira.datas = feira.datas.filter((d) => d !== data)
}

export const definirGerente = (feira, usuarioId, permissoes) => feira.gerentes.set(usuarioId, permissoes)
export const removerGerente = (feira, usuarioId) => feira.gerentes.delete(usuarioId)

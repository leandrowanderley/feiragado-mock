import { erros } from './erros.js'
import { dataValida, hoje } from './datas.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/
const PERMISSOES = ['editarFeira', 'datas', 'convidar', 'remover', 'verLotes', 'bloquearLotes']

function texto(corpo, campo, rotulo, { min = 0, max, aparar = false }) {
  let valor = corpo?.[campo]
  if (aparar && typeof valor === 'string') valor = valor.trim()
  if (typeof valor !== 'string') throw erros.dadosInvalidos(`Informe ${rotulo}.`)
  const tamanho = [...valor].length
  if (tamanho < min) {
    throw erros.dadosInvalidos(
      min === 1 ? `Informe ${rotulo}.` : `O campo ${campo} precisa ter pelo menos ${min} caracteres.`
    )
  }
  if (tamanho > max) throw erros.dadosInvalidos(`O campo ${campo} passa de ${max} caracteres.`)
  return valor
}

export function validarEmail(corpo) {
  const valor = texto(corpo, 'email', 'o e-mail', { max: 254 })
  if (!EMAIL.test(valor)) throw erros.dadosInvalidos('E-mail inválido.')
  return valor.toLowerCase()
}

export const validarCadastro = (corpo) => ({
  nome: texto(corpo, 'nome', 'o nome', { min: 1, max: 120, aparar: true }),
  email: validarEmail(corpo),
  senha: texto(corpo, 'senha', 'a senha', { min: 8, max: 128 })
})

export const validarLogin = (corpo) => ({
  email: validarEmail(corpo),
  senha: texto(corpo, 'senha', 'a senha', { max: 128 })
})

export const validarCodigo = (corpo) => texto(corpo, 'codigo', 'o código', { min: 12, max: 20 })

const opcional = (corpo, campo, max) => {
  const valor = corpo[campo]
  if (valor === undefined || valor === null) return null
  if (typeof valor !== 'string' || [...valor].length > max) throw erros.dadosInvalidos(`Confira o campo ${campo}.`)
  return valor
}

const coordenada = (corpo, campo, limite) => {
  const valor = corpo[campo]
  if (valor === undefined || valor === null) return null
  if (typeof valor !== 'number' || Math.abs(valor) > limite) throw erros.dadosInvalidos(`Confira o campo ${campo}.`)
  return valor
}

export function validarFeiraDados(corpo, cidadeExiste) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) throw erros.dadosInvalidos('Corpo inválido.')
  const nome = texto(corpo, 'nome', 'o nome da feira', { min: 3, max: 120 })
  if (!Number.isInteger(corpo.cidadeId) || !cidadeExiste(corpo.cidadeId)) {
    throw erros.dadosInvalidos('Escolha uma cidade válida.')
  }
  const endereco = texto(corpo, 'endereco', 'o endereço', { min: 1, max: 300 })
  if (typeof corpo.horarioAbertura !== 'string' || !HORA.test(corpo.horarioAbertura)) {
    throw erros.dadosInvalidos('Informe o horário de abertura (HH:MM).')
  }
  const latitude = coordenada(corpo, 'latitude', 90)
  const longitude = coordenada(corpo, 'longitude', 180)
  if ((latitude === null) !== (longitude === null)) {
    throw erros.dadosInvalidos('Latitude e longitude vêm juntas ou nenhuma.')
  }
  const diaSemana = corpo.diaSemana ?? null
  if (diaSemana !== null && !(Number.isInteger(diaSemana) && diaSemana >= 1 && diaSemana <= 7)) {
    throw erros.dadosInvalidos('O dia da semana vai de 1 (segunda) a 7 (domingo).')
  }
  return {
    nome,
    cidadeId: corpo.cidadeId,
    endereco,
    horarioAbertura: corpo.horarioAbertura,
    descricao: opcional(corpo, 'descricao', 2000),
    latitude,
    longitude,
    comoChegar: opcional(corpo, 'comoChegar', 2000),
    estrutura: opcional(corpo, 'estrutura', 2000),
    regrasTaxas: opcional(corpo, 'regrasTaxas', 2000),
    documentosExigidos: opcional(corpo, 'documentosExigidos', 2000),
    diaSemana
  }
}

export function validarPermissoes(corpo) {
  if (!corpo || PERMISSOES.some((p) => typeof corpo[p] !== 'boolean')) {
    throw erros.dadosInvalidos('Informe todas as permissões como sim ou não.')
  }
  return Object.fromEntries(PERMISSOES.map((p) => [p, corpo[p]]))
}

export function validarSituacao(corpo) {
  if (!['agendada', 'cancelada'].includes(corpo?.status)) throw erros.dadosInvalidos('Situação inválida.')
  const motivo = corpo.motivo ?? null
  if (motivo !== null && (typeof motivo !== 'string' || [...motivo].length > 300)) {
    throw erros.dadosInvalidos('O motivo passa de 300 caracteres.')
  }
  return { status: corpo.status, motivo }
}

export function validarDataFutura(valor) {
  if (!dataValida(valor)) throw erros.dadosInvalidos('Informe uma data válida (AAAA-MM-DD).')
  if (valor < hoje()) throw erros.dadosInvalidos('A data já passou.')
  return valor
}

export function lerInteiro(valor, campo, { padrao, min, max = Number.MAX_SAFE_INTEGER }) {
  if (valor === undefined) return padrao
  const numero = typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : NaN
  if (!(numero >= min && numero <= max)) throw erros.dadosInvalidos(`O campo ${campo} é inválido.`)
  return numero
}

import { erros } from './erros.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function texto(corpo, campo, rotulo, { min = 0, max, aparar = false }) {
  let valor = corpo?.[campo]
  if (aparar && typeof valor === 'string') valor = valor.trim()
  if (typeof valor !== 'string') throw erros.dadosInvalidos(`Informe ${rotulo}.`)
  const tamanho = [...valor].length
  if (tamanho < min) {
    throw erros.dadosInvalidos(
      min === 1 ? `Informe ${rotulo}.` : `A ${campo} precisa ter pelo menos ${min} caracteres.`
    )
  }
  if (tamanho > max) throw erros.dadosInvalidos(`O campo ${campo} passa de ${max} caracteres.`)
  return valor
}

function email(corpo) {
  const valor = texto(corpo, 'email', 'o e-mail', { max: 254 })
  if (!EMAIL.test(valor)) throw erros.dadosInvalidos('E-mail inválido.')
  return valor.toLowerCase()
}

export const validarCadastro = (corpo) => ({
  nome: texto(corpo, 'nome', 'o nome', { min: 1, max: 120, aparar: true }),
  email: email(corpo),
  senha: texto(corpo, 'senha', 'a senha', { min: 8, max: 128 })
})

export const validarLogin = (corpo) => ({
  email: email(corpo),
  senha: texto(corpo, 'senha', 'a senha', { max: 128 })
})

export function lerInteiro(valor, campo, { padrao, min, max = Number.MAX_SAFE_INTEGER }) {
  if (valor === undefined) return padrao
  const numero = typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : NaN
  if (!(numero >= min && numero <= max)) throw erros.dadosInvalidos(`O campo ${campo} é inválido.`)
  return numero
}

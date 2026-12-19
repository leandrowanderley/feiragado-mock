import { erros } from './erros.js'

const JANELA_MS = 15 * 60 * 1000
const MAXIMO = 5
export const MAXIMO_LOGIN_IP = 20
export const MAXIMO_CADASTRO_IP = 10

const falhas = new Map()

const recentes = (chave) => (falhas.get(chave) ?? []).filter((t) => t > Date.now() - JANELA_MS)

export function conferirLimite(chave, maximo = MAXIMO) {
  if (recentes(chave).length >= maximo) throw erros.muitasTentativas()
}

export const registrarFalha = (chave) => falhas.set(chave, [...recentes(chave), Date.now()])

export const limparFalhas = (chave) => falhas.delete(chave)

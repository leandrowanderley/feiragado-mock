import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const DIA = 24 * 60 * 60 * 1000
const DIAS_GERADO = 7
const codigos = new Map()

const normalizar = (codigo) => codigo.replace(/[\s-]/g, '').toUpperCase()

for (const { codigo, observacao, diasValidade } of JSON.parse(
  readFileSync(new URL('../data/codigosDono.json', import.meta.url), 'utf8')
)) {
  codigos.set(normalizar(codigo), { observacao, expiraEm: Date.now() + diasValidade * DIA, usadoPor: null })
}

export function buscarCodigo(bruto) {
  const registro = codigos.get(normalizar(bruto))
  return registro && !registro.usadoPor && registro.expiraEm > Date.now() ? registro : null
}

export const marcarUsado = (registro, usuarioId) => {
  registro.usadoPor = usuarioId
}

export function gerarCodigo(observacao) {
  const bruto = Array.from(randomBytes(12), (b) => ALFABETO[b % ALFABETO.length]).join('')
  const expiraEm = Date.now() + DIAS_GERADO * DIA
  codigos.set(bruto, { observacao: observacao ?? null, expiraEm, usadoPor: null })
  return { codigo: bruto.match(/.{4}/g).join('-'), expiraEm: new Date(expiraEm).toISOString() }
}

import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { rotas } from '../src/rotas/index.js'

const pendentes = new Map([
  ['GET /tipos-animal', 'FG-018'],
  ['GET /telas/{}', 'FG-018']
])

const caminhoContrato = process.env.CONTRATO
  ?? new URL('../../feiragado-back/api/openapi.yaml', import.meta.url)
const contrato = parse(readFileSync(caminhoContrato, 'utf8'))

const chave = (metodo, caminho) => `${metodo.toUpperCase()} ${caminho.replace(/\{[^}]+\}|:\w+/g, '{}')}`
const metodos = ['get', 'post', 'put', 'patch', 'delete']

const noContrato = new Set(
  Object.entries(contrato.paths).flatMap(([caminho, item]) =>
    metodos.filter((m) => item[m]).map((m) => chave(m, caminho))
  )
)
const noMock = new Set(rotas.map((r) => chave(r.metodo, r.caminho)))

const faltam = [...noContrato].filter((r) => !noMock.has(r) && !pendentes.has(r))
const sobram = [...noMock].filter((r) => !noContrato.has(r))
const vencidas = [...pendentes.keys()].filter((r) => noMock.has(r) || !noContrato.has(r))

for (const r of faltam) console.log(`falta no mock: ${r}`)
for (const r of sobram) console.log(`fora do contrato: ${r}`)
for (const r of vencidas) console.log(`tirar da lista de pendentes: ${r}`)
for (const [r, card] of pendentes) {
  if (!vencidas.includes(r)) console.log(`pendente (${card}): ${r}`)
}
console.log(`${noContrato.size} rotas no contrato, ${noMock.size} no mock`)
process.exitCode = faltam.length || sobram.length || vencidas.length ? 1 : 0

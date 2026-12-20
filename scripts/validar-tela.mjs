import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import Ajv2020 from 'ajv/dist/2020.js'
import { tiposAnimal } from '../src/dados.js'
import { feirasVisiveis } from '../src/feiras.js'
import { montarHome } from '../src/telas/home.js'

const sdui = process.env.SDUI ?? new URL('../../feiragado-back/api/sdui/', import.meta.url).pathname
const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'))

const validar = new Ajv2020({ strict: false }).compile(ler(`${sdui}/esquema-v1.json`))
const secoes = (resposta) => resposta.tela.secoes.map(({ id, tipo }) => `${tipo}:${id}`)

const resposta = ler(process.argv[2])
const esquemaOk = validar(resposta)
const conferencias = []

if (resposta.tela.id === 'home') {
  const comFeiras = { versaoEsquema: 1, tela: montarHome({ tiposAnimal, feiras: feirasVisiveis() }) }
  const semFeiras = { versaoEsquema: 1, tela: montarHome({ tiposAnimal, feiras: [] }) }
  const exemplo = feirasVisiveis().length > 0 ? 'home_com_feiras' : 'home'
  conferencias.push(
    ['resposta valida contra o esquema', esquemaOk],
    ['mesmas seções e ordem do exemplo', isDeepStrictEqual(secoes(resposta), secoes(ler(`${sdui}/exemplos/${exemplo}.json`)))],
    ['sem feiras tem vazio', validar(semFeiras) && secoes(semFeiras).includes('vazio:sem-feiras')],
    ['com feiras tem prateleira e não tem vazio', validar(comFeiras) && secoes(comFeiras).includes('prateleira_feiras:feiras') && !secoes(comFeiras).includes('vazio:sem-feiras')]
  )
} else {
  conferencias.push(
    ['resposta valida contra o esquema', esquemaOk],
    ['abre com cabeçalho da feira', secoes(resposta)[0] === 'cabecalho_feira:cabecalho'],
    ['fecha com vazio de lotes', secoes(resposta).at(-1) === 'vazio:sem-lotes']
  )
}

for (const [nome, passou] of conferencias) console.log(`${passou ? 'ok   ' : 'FALHA'} ${nome}`)
process.exitCode = conferencias.every(([, passou]) => passou) ? 0 : 1

import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import Ajv2020 from 'ajv/dist/2020.js'
import { montarHome } from '../src/telas/home.js'

const sdui = process.env.SDUI ?? new URL('../../feiragado-back/api/sdui/', import.meta.url).pathname
const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'))
const fixture = (nome) => ler(new URL(`../data/${nome}.json`, import.meta.url))

const validar = new Ajv2020({ strict: false }).compile(ler(`${sdui}/esquema-v1.json`))
const secoes = (resposta) => resposta.tela.secoes.map(({ id, tipo }) => `${tipo}:${id}`)

const resposta = ler(process.argv[2])
const tiposAnimal = fixture('tiposAnimal')
const comFeiras = { versaoEsquema: 1, tela: montarHome({ tiposAnimal, feiras: [{}] }) }
const semFeiras = { versaoEsquema: 1, tela: montarHome({ tiposAnimal, feiras: [] }) }

const conferencias = [
  ['resposta valida contra o esquema', validar(resposta)],
  ['mesmas seções e ordem do exemplo', isDeepStrictEqual(secoes(resposta), secoes(ler(`${sdui}/exemplos/home.json`)))],
  ['sem feiras tem vazio', validar(semFeiras) && secoes(semFeiras).includes('vazio:sem-feiras')],
  ['com feiras não tem vazio', validar(comFeiras) && !secoes(comFeiras).includes('vazio:sem-feiras')]
]

for (const [nome, passou] of conferencias) console.log(`${passou ? 'ok   ' : 'FALHA'} ${nome}`)
process.exitCode = conferencias.every(([, passou]) => passou) ? 0 : 1

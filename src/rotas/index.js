import { catalogo } from './catalogo.js'
import { conta } from './conta.js'
import { sistema } from './sistema.js'
import { telas } from './telas.js'

export const rotas = [...sistema, ...conta, ...catalogo, ...telas]

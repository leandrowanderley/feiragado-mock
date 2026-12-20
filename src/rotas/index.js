import { catalogo } from './catalogo.js'
import { conta } from './conta.js'
import { dono } from './dono.js'
import { feiras } from './feiras.js'
import { fotos } from './fotos.js'
import { sistema } from './sistema.js'
import { telas } from './telas.js'

export const rotas = [...sistema, ...conta, ...dono, ...catalogo, ...feiras, ...fotos, ...telas]

import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const ler = (nome) => JSON.parse(readFileSync(new URL(`../data/${nome}.json`, import.meta.url), 'utf8'))

const usuarios = new Map(ler('usuarios').map((u) => [u.id, u]))

export const tiposAnimal = ler('tiposAnimal')
export const feiras = ler('feiras')

export const usuarioPorId = (id) => usuarios.get(id)

export const usuarioPorEmail = (email) => [...usuarios.values()].find((u) => u.email === email)

export function criarUsuario({ nome, email, senha }) {
  const usuario = { id: randomUUID(), nome, email, senha, papel: 'usuario', donoDeFeira: false }
  usuarios.set(usuario.id, usuario)
  return usuario
}

export const apagarUsuario = (id) => usuarios.delete(id)

export const usuarioPublico = ({ id, nome, email, papel, donoDeFeira }) => ({
  id,
  nome,
  email,
  papel,
  donoDeFeira
})

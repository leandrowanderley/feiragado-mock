import { erros } from './erros.js'

export function lerPartes(req) {
  const corpo = req.body
  const casa = /boundary=(?:"([^"]+)"|([^;\s]+))/.exec(req.get('content-type') ?? '')
  if (!Buffer.isBuffer(corpo) || !casa) throw erros.dadosInvalidos('Envie o formulário em multipart.')
  const delimitador = Buffer.from(`--${casa[1] ?? casa[2]}`)
  const partes = {}
  let inicio = corpo.indexOf(delimitador)
  while (inicio !== -1) {
    const proximo = corpo.indexOf(delimitador, inicio + delimitador.length)
    if (proximo === -1) break
    const parte = corpo.subarray(inicio + delimitador.length + 2, proximo - 2)
    const fim = parte.indexOf('\r\n\r\n')
    const nome = fim === -1 ? undefined : /\bname="([^"]+)"/.exec(parte.subarray(0, fim).toString('utf8'))?.[1]
    if (nome) partes[nome] = { conteudo: parte.subarray(fim + 4) }
    inicio = proximo
  }
  return partes
}

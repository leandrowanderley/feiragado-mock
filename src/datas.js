const FUSO = 'America/Sao_Paulo'

export const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date())

export function somarDias(data, dias) {
  const d = new Date(`${data}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export const diaSemanaISO = (data) => new Date(`${data}T00:00:00Z`).getUTCDay() || 7

export const dataValida = (texto) =>
  typeof texto === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(texto) &&
  new Date(`${texto}T00:00:00Z`).toISOString().startsWith(texto)

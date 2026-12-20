import { publico } from '../feiras.js'

const dia = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

const bloco = (id, titulo, texto) => (texto ? [{ id, tipo: 'bloco_texto', dados: { titulo, texto } }] : [])

export function montarFeira(feira) {
  const f = publico(feira)
  return {
    id: 'feira',
    titulo: f.nome,
    secoes: [
      {
        id: 'cabecalho',
        tipo: 'cabecalho_feira',
        dados: {
          feiraId: f.id,
          nome: f.nome,
          cidade: f.cidade,
          uf: f.uf,
          endereco: f.endereco,
          horario: f.horarioAbertura,
          capaUrl: f.capaUrl,
          proximasDatas: f.datas.slice(0, 4).map(({ data, status }) => ({ data, cancelada: status === 'cancelada' }))
        }
      },
      ...f.datas
        .filter((d) => d.status === 'cancelada')
        .map((d) => ({
          id: `cancelada-${d.id}`,
          tipo: 'aviso',
          dados: {
            titulo: 'Data cancelada',
            texto: `Não haverá feira em ${dia(d.data)}.${d.motivoCancelamento ? ` Motivo: ${d.motivoCancelamento}.` : ''}`,
            estilo: 'alerta'
          }
        })),
      ...bloco('descricao', 'Sobre a feira', f.descricao),
      ...bloco('como-chegar', 'Como chegar', f.comoChegar),
      ...bloco('estrutura', 'Estrutura', f.estrutura),
      ...bloco('regras-taxas', 'Regras e taxas', f.regrasTaxas),
      ...bloco('documentos', 'Documentos exigidos', f.documentosExigidos),
      {
        id: 'sem-lotes',
        tipo: 'vazio',
        dados: { titulo: 'Ainda não há lotes', texto: 'Os lotes aparecem aqui antes do dia da feira.' }
      }
    ]
  }
}

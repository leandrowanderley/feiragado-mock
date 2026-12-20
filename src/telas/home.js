const faixaTipos = (tipos) => ({
  id: 'tipos',
  tipo: 'faixa_tipos_animal',
  dados: {
    itens: tipos.map(({ slug, nome, icone }) => ({
      slug,
      nome,
      ...(icone && { icone }),
      acao: { tipo: 'abrir_busca', parametros: { tipoAnimal: slug } }
    }))
  }
})

const prateleira = (feiras) => ({
  id: 'feiras',
  tipo: 'prateleira_feiras',
  dados: {
    titulo: 'Feiras',
    itens: feiras.map(({ feiraId, nome, cidade, uf, capaUrl, proximaData }) => ({
      feiraId,
      nome,
      cidade,
      uf,
      capaUrl,
      ...(proximaData && { proximaData }),
      acao: { tipo: 'abrir_feira', feiraId }
    }))
  }
})

export function montarHome({ tiposAnimal, feiras }) {
  const secoes = [
    {
      id: 'busca',
      tipo: 'busca_topo',
      dados: { placeholder: 'Buscar boi, cidade, feira' },
      acao: { tipo: 'abrir_busca' }
    },
    faixaTipos(tiposAnimal)
  ]
  if (feiras.length > 0) secoes.push(prateleira(feiras))
  secoes.push({
    id: 'dica',
    tipo: 'dica_seguranca',
    dados: { titulo: 'Negocie com segurança', texto: 'Veja os animais e os documentos antes de pagar.' }
  })
  if (feiras.length === 0) {
    secoes.push({
      id: 'sem-feiras',
      tipo: 'vazio',
      dados: { titulo: 'Ainda não há feiras', texto: 'Volte em breve para ver as próximas feiras.' },
      acao: { tipo: 'recarregar' }
    })
  }
  return { id: 'home', titulo: 'Início', secoes }
}

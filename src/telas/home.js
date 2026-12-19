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

export function montarHome({ tiposAnimal, feiras }) {
  const secoes = [
    {
      id: 'busca',
      tipo: 'busca_topo',
      dados: { placeholder: 'Buscar boi, cidade, feira' },
      acao: { tipo: 'abrir_busca' }
    },
    faixaTipos(tiposAnimal),
    {
      id: 'dica',
      tipo: 'dica_seguranca',
      dados: { titulo: 'Negocie com segurança', texto: 'Veja os animais e os documentos antes de pagar.' }
    }
  ]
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

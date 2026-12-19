export class ErroApi extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

export const erros = {
  dadosInvalidos: (mensagem) => new ErroApi(400, 'dados_invalidos', mensagem),
  naoAutenticado: () => new ErroApi(401, 'nao_autenticado', 'Entre para continuar.'),
  credenciaisInvalidas: () => new ErroApi(401, 'credenciais_invalidas', 'E-mail ou senha incorretos.'),
  rotaNaoEncontrada: () => new ErroApi(404, 'rota_nao_encontrada', 'Rota não encontrada.'),
  telaNaoEncontrada: () => new ErroApi(404, 'tela_nao_encontrada', 'Tela não encontrada.'),
  emailEmUso: () => new ErroApi(409, 'email_em_uso', 'Este e-mail já tem cadastro.'),
  muitasTentativas: () =>
    new ErroApi(429, 'muitas_tentativas', 'Muitas tentativas. Espere um pouco e tente de novo.'),
  interno: () => new ErroApi(500, 'erro_interno', 'Algo deu errado. Tente de novo.')
}

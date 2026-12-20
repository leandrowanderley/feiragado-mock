export class ErroApi extends Error {
  constructor(status, codigo, mensagem) {
    super(mensagem)
    this.status = status
    this.codigo = codigo
  }
}

export const erros = {
  dadosInvalidos: (mensagem) => new ErroApi(400, 'dados_invalidos', mensagem),
  fotoInvalida: () => new ErroApi(400, 'foto_invalida', 'Envie uma foto JPEG ou PNG.'),
  naoAutenticado: () => new ErroApi(401, 'nao_autenticado', 'Entre para continuar.'),
  credenciaisInvalidas: () => new ErroApi(401, 'credenciais_invalidas', 'E-mail ou senha incorretos.'),
  semPermissao: () => new ErroApi(403, 'sem_permissao', 'Você não tem permissão para isso.'),
  rotaNaoEncontrada: () => new ErroApi(404, 'rota_nao_encontrada', 'Rota não encontrada.'),
  telaNaoEncontrada: () => new ErroApi(404, 'tela_nao_encontrada', 'Tela não encontrada.'),
  feiraNaoEncontrada: () => new ErroApi(404, 'feira_nao_encontrada', 'Feira não encontrada.'),
  dataNaoEncontrada: () => new ErroApi(404, 'data_nao_encontrada', 'Data não encontrada.'),
  gerenteNaoEncontrado: () => new ErroApi(404, 'gerente_nao_encontrado', 'Gerente não encontrado.'),
  usuarioNaoEncontrado: () => new ErroApi(404, 'usuario_nao_encontrado', 'Ninguém tem cadastro com este e-mail.'),
  codigoInvalido: () => new ErroApi(404, 'codigo_invalido', 'Código inválido ou já usado.'),
  fotoNaoEncontrada: () => new ErroApi(404, 'foto_nao_encontrada', 'Foto não encontrada.'),
  emailEmUso: () => new ErroApi(409, 'email_em_uso', 'Este e-mail já tem cadastro.'),
  dataJaExiste: () => new ErroApi(409, 'data_ja_existe', 'Esta data já está no calendário da feira.'),
  dataPassada: () => new ErroApi(409, 'data_passada', 'Data passada não pode ser alterada.'),
  dataRecorrente: () => new ErroApi(409, 'data_recorrente', 'Data do dia fixo só pode ser cancelada.'),
  gerenteJaAdicionado: () => new ErroApi(409, 'gerente_ja_adicionado', 'Esta pessoa já é gerente da feira.'),
  fotoGrande: () => new ErroApi(413, 'foto_grande', 'A foto precisa ter até 4 MB.'),
  muitasTentativas: () =>
    new ErroApi(429, 'muitas_tentativas', 'Muitas tentativas. Espere um pouco e tente de novo.'),
  interno: () => new ErroApi(500, 'erro_interno', 'Algo deu errado. Tente de novo.')
}

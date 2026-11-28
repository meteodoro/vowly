// Contratos de /api/perfil e /api/preferencias (como a API devolve e recebe).

export interface AtualizarNomeRequest {
  nome: string;
}

export interface PerfilResposta {
  nome: string;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

export interface ExcluirContaRequest {
  senha: string;
}

/** GET e PUT /api/preferencias. */
export interface PreferenciasAvisosApi {
  parcelas: boolean;
  compromissos: boolean;
  tarefas: boolean;
}

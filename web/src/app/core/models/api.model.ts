// Espelha os DTOs da API.

export type Perfil = 'Casal' | 'Admin';

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface RegistrarRequest extends LoginRequest {
  nome: string;
}

export interface AuthResposta {
  token: string;
  expiraEm: string;
  nome: string;
  perfil: Perfil;
}

// Formato padrão dos erros da API
export interface ErroApi {
  mensagem: string;
  erros?: Record<string, string[]>;
  detalhe?: string;
}

export interface Casamento {
  id: number;
  nomeNoivo1: string;
  nomeNoivo2: string;
  dataPrevista: string; // 'yyyy-MM-dd'
  localNome: string | null;
  cidade: string | null;
  orcamentoTotal: number;
}

export interface SalvarCasamentoRequest {
  nomeNoivo1: string;
  nomeNoivo2: string;
  dataPrevista: string; // 'yyyy-MM-dd'
  localNome: string | null;
  cidade: string | null;
  orcamentoTotal: number;
}

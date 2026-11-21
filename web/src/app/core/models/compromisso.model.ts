export interface Compromisso {
  id: number;
  titulo: string;
  /** Data no formato ISO (aaaa-mm-dd). */
  data: string;
  /** Horário no formato HH:mm, ou null quando o compromisso não tem hora marcada. */
  hora: string | null;
  local: string | null;
  concluido: boolean;
}

/** Dados editáveis de um compromisso (cadastro e edição). */
export interface DadosCompromisso {
  titulo: string;
  data: string;
  hora: string | null;
  local: string | null;
}

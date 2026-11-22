export interface Compromisso {
  id: number;
  titulo: string;
  /** Tipo do compromisso (um dos TIPOS_COMPROMISSO; a API aceita qualquer texto até 50). */
  tipo: string;
  /** Data no formato ISO (aaaa-mm-dd), no horário de Brasília. */
  data: string;
  /** Horário no formato HH:mm, ou null quando o compromisso não tem hora marcada. */
  hora: string | null;
  local: string | null;
  observacoes: string | null;
  concluido: boolean;
  /** Dias de antecedência do lembrete. Não é editado na tela: é guardado para devolver à API. */
  antecedenciaLembreteDias: number;
}

/** Dados editáveis de um compromisso (cadastro e edição). */
export interface DadosCompromisso {
  titulo: string;
  tipo: string;
  data: string;
  hora: string | null;
  local: string | null;
  observacoes: string | null;
}

export const TIPOS_COMPROMISSO = ['Reunião', 'Prova', 'Degustação', 'Visita', 'Pagamento', 'Outro'] as const;
export const TIPO_PADRAO = 'Outro';

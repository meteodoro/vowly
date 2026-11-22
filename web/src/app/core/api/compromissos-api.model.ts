// Contratos da API de compromissos (JSON em camelCase). Os enums chegam como texto.
// dataHora é um instante em UTC (ex.: "2026-11-25T17:00:00Z"); a API considera o horário de Brasília (UTC-3).

export type StatusCompromissoApi = 'Pendente' | 'Concluido';

export interface CompromissoApi {
  id: number;
  titulo: string;
  tipo: string;
  dataHora: string;
  local: string | null;
  observacoes: string | null;
  status: StatusCompromissoApi;
  antecedenciaLembreteDias: number;
  /** Pendente e com a data/hora já passada. */
  atrasado: boolean;
}

export interface SalvarCompromissoApi {
  titulo: string;
  tipo: string;
  /** Horário de Brasília, sem fuso: "2026-11-25T14:00:00". */
  dataHora: string;
  local: string | null;
  observacoes: string | null;
  status: StatusCompromissoApi;
  antecedenciaLembreteDias: number;
}

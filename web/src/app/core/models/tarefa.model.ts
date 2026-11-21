export type IdEtapa =
  | 'primeiros-passos'
  | 'contratacoes'
  | 'visual'
  | 'detalhes'
  | 'convites'
  | 'ultimos'
  | 'semana'
  | 'depois';

export interface Tarefa {
  id: number;
  titulo: string;
  prazo: string | null;
  responsavel: string | null;
  concluida: boolean;
  etapa: IdEtapa | null;
}

export type DadosTarefa = Omit<Tarefa, 'id' | 'concluida'>;

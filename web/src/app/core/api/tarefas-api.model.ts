// Contratos da API de tarefas (JSON em camelCase; prazo em aaaa-mm-dd).
export interface TarefaApi {
  id: number;
  titulo: string;
  prazo: string | null;
  responsavel: string | null;
  concluida: boolean;
  /** Id da etapa do checklist pronto; null = "Outras tarefas". */
  etapa: string | null;
}

/** Corpo de POST /tarefas e PUT /tarefas/{id}. */
export interface SalvarTarefaApi {
  titulo: string;
  prazo: string | null;
  responsavel: string | null;
  etapa: string | null;
}

/** Corpo de PATCH /tarefas/{id}/conclusao. */
export interface DefinirConclusaoApi {
  concluida: boolean;
}

/** Corpo de POST /tarefas/lote (máximo 100). */
export interface CriarTarefasLoteApi {
  tarefas: { titulo: string; prazo: string | null; etapa: string | null }[];
}

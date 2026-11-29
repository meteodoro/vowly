import { CriarDespesaApi, DespesaApi } from './despesas-api.model';

// Contratos da API de fornecedores (JSON em camelCase). O status chega como texto.
export type StatusFornecedorApi = 'Cotando' | 'Contratado' | 'Descartado';

export interface FornecedorApi {
  id: number;
  nome: string;
  /** Nome da categoria do serviço (texto livre, sem vínculo com a tabela de categorias). */
  servico: string;
  status: StatusFornecedorApi;
  contato: string | null;
  telefone: string | null;
  email: string | null;
  observacoes: string | null;
  valorOrcado: number | null;
  condicoesPagamento: string | null;
  pros: string[];
  contras: string[];
}

/** Corpo de POST /fornecedores e PUT /fornecedores/{id}. */
export type SalvarFornecedorApi = Omit<FornecedorApi, 'id'>;

/** Corpo de POST /fornecedores/{id}/contratar. */
export interface ContratarFornecedorApi {
  descartadoId: number | null;
  despesa: CriarDespesaApi;
}

export interface ContratacaoApi {
  escolhido: FornecedorApi;
  descartado: FornecedorApi | null;
  despesa: DespesaApi;
}

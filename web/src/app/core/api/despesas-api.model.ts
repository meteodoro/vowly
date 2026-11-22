// Contratos da API de despesas e parcelas (JSON em camelCase; datas em aaaa-mm-dd).
// Os enums chegam como texto: "APagar", "EmPagamento", "Paga".

export type StatusDespesaApi = 'APagar' | 'EmPagamento' | 'Paga';

export interface DespesaApi {
  id: number;
  descricao: string;
  valorTotal: number;
  observacoes: string | null;
  status: StatusDespesaApi;
  categoriaId: number;
  categoriaNome: string;
  fornecedorId: number | null;
  quantidadeParcelas: number;
  proximoVencimento: string | null;
}

export interface CriarDespesaApi {
  descricao: string;
  valorTotal: number;
  categoriaId: number;
  quantidadeParcelas: number;
  primeiroVencimento: string;
  status: 'APagar' | 'Paga';
}

export interface AtualizarDespesaApi {
  descricao: string;
  valorTotal: number;
  categoriaId: number;
  fornecedorId: number | null;
  observacoes: string | null;
  /** Só vale para despesa à vista. */
  primeiroVencimento: string | null;
  status: 'APagar' | 'Paga';
}

export interface ParcelaApi {
  id: number;
  despesaId: number;
  numero: number;
  valor: number;
  dataVencimento: string;
  dataPagamento: string | null;
  paga: boolean;
}

export interface ParcelaDoMesApi extends ParcelaApi {
  despesaDescricao: string;
  categoriaNome: string;
  totalParcelas: number;
}

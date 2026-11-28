// Contrato de GET /api/dashboard/resumo (como a API devolve).

export type NivelAlerta = 'Normal' | 'Atencao' | 'Estourado';

export interface GastoCategoriaApi {
  categoriaId: number;
  nome: string;
  valor: number;
}

export interface ResumoFinanceiroApi {
  orcamentoTotal: number;
  /** Soma de todas as despesas. */
  comprometido: number;
  /** Despesas à vista pagas + parcelas pagas. */
  pago: number;
  /** comprometido - pago. */
  aPagar: number;
  /** Parte do "a pagar" em despesas já iniciadas (status EmPagamento). */
  emPagamento: number;
  /** Parte do "a pagar" em despesas ainda não iniciadas. */
  naoIniciado: number;
  /** orcamentoTotal - comprometido (negativo = orçamento estourado). */
  saldo: number;
  /** Comprometido sobre o orçamento, com 1 casa decimal (ex.: 87.5). */
  percentual: number;
  alerta: NivelAlerta;
  /** Maior gasto primeiro; só categorias com gasto. */
  porCategoria: GastoCategoriaApi[];
}

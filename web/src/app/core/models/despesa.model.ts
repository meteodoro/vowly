export type StatusDespesa = 'paga' | 'a_pagar' | 'em_pagamento' | 'atrasada';

export interface Despesa {
  id: number;
  descricao: string;
  categoriaId: number;
  /** Nome da categoria. */
  categoria: string;
  /** Valor total da despesa, em reais. */
  valor: number;
  /** Próximo vencimento em aberto (ou o da última parcela, se tudo está pago), no formato ISO (aaaa-mm-dd). */
  vencimento: string;
  status: StatusDespesa;
  /** Quantidade de parcelas (1 = à vista). */
  parcelas: number;
  /** Guardados para devolver à API na edição, sem apagar o vínculo. */
  fornecedorId: number | null;
  observacoes: string | null;
}

export interface NovaDespesa {
  descricao: string;
  categoriaId: number;
  valorTotal: number;
  parcelas: number;
  /** Vencimento da 1ª parcela, no formato ISO (aaaa-mm-dd). */
  primeiroVencimento: string;
  status?: 'a_pagar' | 'paga';
}

export const CATEGORIAS = [
  'Buffet',
  'Decoração',
  'Fotografia',
  'Vestido',
  'Música',
  'Assessoria',
  'Itens gerais',
] as const;

export type StatusDespesa = 'paga' | 'a_pagar' | 'em_pagamento' | 'atrasada';

export interface Despesa {
  id: number;
  descricao: string;
  categoria: string;
  /** Valor total da despesa, em reais. */
  valor: number;
  /** Próximo vencimento, no formato ISO (aaaa-mm-dd). */
  vencimento: string;
  status: StatusDespesa;
  /** Quantidade de parcelas (1 = à vista). */
  parcelas: number;
}

export interface NovaDespesa {
  descricao: string;
  categoria: string;
  valorTotal: number;
  parcelas: number;
  /** Vencimento da 1ª parcela, no formato ISO (aaaa-mm-dd). */
  primeiroVencimento: string;
  status?: 'a_pagar' | 'paga';
}

// TODO: trocar pela lista de categorias vinda da API, se ela for configurável.
export const CATEGORIAS = [
  'Buffet',
  'Decoração',
  'Fotografia',
  'Vestido',
  'Música',
  'Assessoria',
  'Itens gerais',
] as const;

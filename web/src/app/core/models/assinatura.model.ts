export type IdPlano = 'gratuito' | 'premium';

/** Situação detalhada do plano. "premium_cancelado" ainda é Premium até a data de validade. */
export type SituacaoPlano = 'gratuito' | 'premium_ativo' | 'premium_cancelado' | 'premium_vencido';

/** Plano à venda, como aparece na tela de assinatura. */
export interface Plano {
  id: IdPlano;
  nome: string;
  /** Texto em destaque do card: o preço ou o limite do plano. */
  preco: string;
  beneficios: string[];
  /** Selo opcional no canto do card (ex.: "Mais completo"). */
  destaque?: string;
}

/** Situação da assinatura de quem está logado. */
export interface Assinatura {
  plano: IdPlano;
  /** Limite de despesas do plano, ou null quando é ilimitado. */
  limiteDespesas: number | null;
  despesasUsadas: number;
  situacao: SituacaoPlano;
  /** Até quando o Premium vale (aaaa-mm-dd, horário de Brasília), ou null no plano gratuito. */
  validoAte: string | null;
  /** Preço mensal do Premium, vindo da API. */
  precoPremium: number;
}

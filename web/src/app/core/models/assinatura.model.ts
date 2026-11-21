export type IdPlano = 'gratuito' | 'premium';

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
}

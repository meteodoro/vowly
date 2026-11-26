// Contrato da API de assinatura (JSON em camelCase). Os enums chegam como texto.

export type SituacaoPlanoApi = 'Gratuito' | 'PremiumAtivo' | 'PremiumCancelado' | 'PremiumVencido';

export interface AssinaturaApi {
  situacao: SituacaoPlanoApi;
  /** Premium dentro da vigência (inclui o cancelado que ainda não venceu). */
  premiumVigente: boolean;
  dataInicio: string | null;
  /** Fim da vigência já paga, em UTC. */
  dataFim: string | null;
  valorMensal: number | null;
  despesasCadastradas: number;
  /** Null quando o Premium está vigente (sem limite). */
  limiteDespesas: number | null;
  precoPremium: number;
}

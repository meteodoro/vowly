/** Dados do casamento como as telas usam (tela inicial, sidebar, checklist e configurações). */
export interface DadosCasamento {
  nomeNoivo1: string;
  nomeNoivo2: string;
  /** Data do casamento, no formato ISO (aaaa-mm-dd). */
  data: string;
  localNome: string;
  cidade: string;
  /** Orçamento total, em reais. */
  orcamento: number;
}

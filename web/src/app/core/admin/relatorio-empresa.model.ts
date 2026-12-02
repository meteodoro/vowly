export interface CustoFixo {
  nome: string;
  valor: number;
}

export interface MesRelatorio {
  ano: number;
  mes: number; // 1 a 12
  assinantes: number;
  receita: number;
  gateway: number; // taxa do gateway de pagamento no mês
  custos: number;
  lucro: number; // receita − gateway − custos
}

export interface RelatorioEmpresa {
  precoPremium: number;
  liquidoPorAssinante: number; // preço − taxa do gateway
  custosFixos: CustoFixo[];
  meses: MesRelatorio[];
}

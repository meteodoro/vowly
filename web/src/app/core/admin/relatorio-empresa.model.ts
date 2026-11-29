export interface CustoFixo {
  nome: string;
  valor: number;
}

export interface MesRelatorio {
  ano: number;
  mes: number; // 1 a 12
  assinantes: number;
  receita: number;
  custos: number;
  lucro: number;
}

export interface RelatorioEmpresa {
  precoPremium: number;
  custosFixos: CustoFixo[];
  meses: MesRelatorio[];
}

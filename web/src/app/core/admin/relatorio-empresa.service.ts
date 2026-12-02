import { Service } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CustoFixo, MesRelatorio, RelatorioEmpresa } from './relatorio-empresa.model';

// DADOS DE DEMONSTRAÇÃO, alinhados ao slide 9 da apresentação (1.000 usuários).
// Para usar a API de verdade, troque o corpo de obter() por uma chamada HTTP
// ao relatório do Admin: a tela não precisa mudar.

const PRECO_PREMIUM = 19.9;

// Gateway Asaas no cartão: R$ 0,49 + 2,99% de R$ 19,90 = R$ 1,085 por assinatura.
const TAXA_GATEWAY = 1.085;
// Como no slide 9: 19,90 − 1,09 (taxa arredondada) = R$ 18,81 líquidos por assinante.
const LIQUIDO_POR_ASSINANTE = 18.81;

// Operação com 1.000 usuários: R$ 659 por mês (slide 9).
const CUSTOS_FIXOS: CustoFixo[] = [
  { nome: 'Render (API, Gateway e MCP)', valor: 340 },
  { nome: 'Neon (PostgreSQL)', valor: 210 },
  { nome: 'E-mail (Resend)', valor: 106 },
  { nome: 'Domínio', valor: 3 },
];

// Empresa que começa no prejuízo, cruza o equilíbrio (36 assinantes) em agosto
// e termina em novembro no cenário-base do slide: 50 assinantes (5% de 1.000), lucro de ~R$ 282.
const ASSINANTES_POR_MES = [
  { ano: 2026, mes: 6, assinantes: 12 },
  { ano: 2026, mes: 7, assinantes: 24 },
  { ano: 2026, mes: 8, assinantes: 36 },
  { ano: 2026, mes: 9, assinantes: 42 },
  { ano: 2026, mes: 10, assinantes: 46 },
  { ano: 2026, mes: 11, assinantes: 50 },
];

// Contas em centavos para não acumular erro de arredondamento
const emCentavos = (valor: number) => Math.round(valor * 100);

/** RN03: custos fixos ÷ líquido por assinante (preço menos gateway), arredondado para cima. */
export function pontoDeEquilibrio(custosFixos: number, liquidoPorAssinante: number): number {
  return Math.ceil(emCentavos(custosFixos) / emCentavos(liquidoPorAssinante));
}

@Service()
export class RelatorioEmpresaService {
  obter(): Observable<RelatorioEmpresa> {
    const custosTotal = CUSTOS_FIXOS.reduce((soma, custo) => soma + custo.valor, 0);

    const meses: MesRelatorio[] = ASSINANTES_POR_MES.map(({ ano, mes, assinantes }) => {
      const receitaCentavos = assinantes * emCentavos(PRECO_PREMIUM);
      const gatewayCentavos = Math.round(assinantes * TAXA_GATEWAY * 100);
      return {
        ano,
        mes,
        assinantes,
        receita: receitaCentavos / 100,
        gateway: gatewayCentavos / 100,
        custos: custosTotal,
        lucro: (receitaCentavos - gatewayCentavos - emCentavos(custosTotal)) / 100, // RN02
      };
    });

    return of({
      precoPremium: PRECO_PREMIUM,
      liquidoPorAssinante: LIQUIDO_POR_ASSINANTE,
      custosFixos: CUSTOS_FIXOS,
      meses,
    });
  }
}

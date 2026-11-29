import { Service } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CustoFixo, MesRelatorio, RelatorioEmpresa } from './relatorio-empresa.model';

// DADOS DE DEMONSTRAÇÃO. Para usar a API de verdade, troque o corpo de obter()
// por uma chamada HTTP ao relatório do Admin: a tela não precisa mudar.

const PRECO_PREMIUM = 19.9;

const CUSTOS_FIXOS: CustoFixo[] = [
  { nome: 'Hospedagem da API e do banco', valor: 60 },
  { nome: 'Domínio e armazenamento', valor: 30 },
  { nome: 'Ferramentas de desenvolvimento e e-mail', valor: 30 },
];

// Empresa que começa no prejuízo e cruza o ponto de equilíbrio (7 assinantes) em julho.
const ASSINANTES_POR_MES = [
  { ano: 2026, mes: 6, assinantes: 3 },
  { ano: 2026, mes: 7, assinantes: 7 },
  { ano: 2026, mes: 8, assinantes: 12 },
  { ano: 2026, mes: 9, assinantes: 19 },
  { ano: 2026, mes: 10, assinantes: 27 },
  { ano: 2026, mes: 11, assinantes: 38 },
];

// Contas em centavos para não acumular erro de arredondamento
const emCentavos = (valor: number) => Math.round(valor * 100);

/** RN03: custos fixos ÷ preço do Premium, arredondado para cima. */
export function pontoDeEquilibrio(custosFixos: number, precoPremium: number): number {
  return Math.ceil(emCentavos(custosFixos) / emCentavos(precoPremium));
}

@Service()
export class RelatorioEmpresaService {
  obter(): Observable<RelatorioEmpresa> {
    const custosTotal = CUSTOS_FIXOS.reduce((soma, custo) => soma + custo.valor, 0);

    const meses: MesRelatorio[] = ASSINANTES_POR_MES.map(({ ano, mes, assinantes }) => {
      const receitaCentavos = assinantes * emCentavos(PRECO_PREMIUM);
      return {
        ano,
        mes,
        assinantes,
        receita: receitaCentavos / 100,
        custos: custosTotal,
        lucro: (receitaCentavos - emCentavos(custosTotal)) / 100, // RN02
      };
    });

    return of({ precoPremium: PRECO_PREMIUM, custosFixos: CUSTOS_FIXOS, meses });
  }
}

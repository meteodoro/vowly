import { Despesa } from '../models/despesa.model';
import { Parcela } from '../models/parcela.model';

export interface ResumoFinanceiro {
  /** Soma de todas as despesas cadastradas. */
  comprometido: number;
  /** O que já foi pago: despesas à vista pagas e parcelas pagas. */
  pago: number;
  /** O que ainda falta pagar (comprometido menos pago). */
  aPagar: number;
  /** Parte do "a pagar" que está em despesas já iniciadas (com alguma parcela paga). */
  emPagamento: number;
  /** Parte do "a pagar" que ainda não começou a ser paga. */
  naoIniciado: number;
}

export interface FatiaCategoria {
  nome: string;
  percentual: number;
  valor: number;
}

const arredondar = (valor: number): number => Math.round(valor * 100) / 100;

/** Valor já pago de uma despesa: tudo, se estiver paga; senão, a soma das parcelas pagas. */
function pagoDaDespesa(despesa: Despesa, parcelas: Parcela[]): number {
  if (despesa.status === 'paga') return despesa.valor;
  return parcelas.filter((p) => p.paga).reduce((soma, p) => soma + p.valor, 0);
}

/**
 * Calcula os totais do resumo. Quando a API tiver um endpoint de resumo, esta conta
 * deve passar para o servidor (paginação e muitos registros inviabilizam somar no navegador).
 */
export function calcularResumo(despesas: Despesa[], parcelas: Parcela[]): ResumoFinanceiro {
  const porDespesa = new Map<number, Parcela[]>();
  for (const parcela of parcelas) {
    porDespesa.set(parcela.despesaId, [...(porDespesa.get(parcela.despesaId) ?? []), parcela]);
  }

  let comprometido = 0;
  let pago = 0;
  let emPagamento = 0;

  for (const despesa of despesas) {
    const pagoDela = pagoDaDespesa(despesa, porDespesa.get(despesa.id) ?? []);
    comprometido += despesa.valor;
    pago += pagoDela;
    if (despesa.status === 'em_pagamento') emPagamento += Math.max(0, despesa.valor - pagoDela);
  }

  const aPagar = Math.max(0, comprometido - pago);
  return {
    comprometido: arredondar(comprometido),
    pago: arredondar(pago),
    aPagar: arredondar(aPagar),
    emPagamento: arredondar(emPagamento),
    naoIniciado: arredondar(Math.max(0, aPagar - emPagamento)),
  };
}

/**
 * Agrupa os gastos por categoria: as maiores aparecem separadas e o resto vira "Outros".
 * Os percentuais somam sempre 100 (a diferença de arredondamento vai para a maior fatia).
 */
export function distribuirCategorias(despesas: Despesa[], maximo = 3): FatiaCategoria[] {
  const total = despesas.reduce((soma, d) => soma + d.valor, 0);
  if (total <= 0) return [];

  const porCategoria = new Map<string, number>();
  for (const despesa of despesas) {
    porCategoria.set(despesa.categoria, (porCategoria.get(despesa.categoria) ?? 0) + despesa.valor);
  }

  const ordenadas = [...porCategoria].sort((a, b) => b[1] - a[1]);
  const principais = ordenadas.slice(0, maximo);
  const restoValor = ordenadas.slice(maximo).reduce((soma, [, valor]) => soma + valor, 0);
  if (restoValor > 0) principais.push(['Outros', restoValor]);

  const fatias = principais.map(([nome, valor]) => ({
    nome,
    valor: arredondar(valor),
    percentual: Math.round((valor / total) * 100),
  }));

  const diferenca = 100 - fatias.reduce((soma, f) => soma + f.percentual, 0);
  if (diferenca !== 0) fatias[0].percentual += diferenca;

  return fatias;
}

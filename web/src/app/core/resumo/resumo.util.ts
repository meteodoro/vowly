import { GastoCategoriaApi } from '../api/dashboard-api.model';

export interface FatiaCategoria {
  nome: string;
  percentual: number;
  valor: number;
}

const arredondar = (valor: number): number => Math.round(valor * 100) / 100;

/**
 * Prepara o gráfico de categorias: as maiores aparecem separadas e o resto vira "Outros".
 * Os totais financeiros vêm da API; aqui só se agrupa para o desenho.
 * Os percentuais somam sempre 100 (a diferença de arredondamento vai para a maior fatia).
 */
export function distribuirCategorias(gastos: GastoCategoriaApi[], maximo = 3): FatiaCategoria[] {
  const total = gastos.reduce((soma, g) => soma + g.valor, 0);
  if (total <= 0) return [];

  const ordenadas = [...gastos].sort((a, b) => b.valor - a.valor);
  const principais: [string, number][] = ordenadas.slice(0, maximo).map((g) => [g.nome, g.valor]);
  const restoValor = ordenadas.slice(maximo).reduce((soma, g) => soma + g.valor, 0);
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

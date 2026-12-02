import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { MesRelatorio, RelatorioEmpresa } from '../../core/admin/relatorio-empresa.model';
import { RelatorioEmpresaService, pontoDeEquilibrio } from '../../core/admin/relatorio-empresa.service';
import { iniciaisDoNome } from '../../core/perfil/perfil.util';

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// Geometria do gráfico (viewBox 600 x 260)
const GRAFICO = { largura: 600, altura: 260, esquerda: 48, direita: 12, topo: 20, base: 40, larguraBarra: 44 };

interface MarcaEixo {
  y: number;
  rotulo: string;
}

interface BarraGrafico {
  x: number;
  y: number;
  largura: number;
  altura: number;
  centro: number;
  rotulo: string;
  valor: string;
}

// Painel da empresa (perfil Admin): receita, custos, lucro e ponto de equilíbrio.
// Mostra só números da empresa, nunca dados dos casamentos.
@Component({
  selector: 'app-admin',
  standalone: true,
  templateUrl: './admin.page.html',
})
export class AdminPage {
  protected readonly auth = inject(AuthService);
  private readonly relatorioService = inject(RelatorioEmpresaService);

  private readonly relatorio = signal<RelatorioEmpresa | null>(null);

  protected readonly nome = computed(() => this.auth.sessao()?.nome ?? 'Administrador');
  protected readonly iniciais = computed(() => iniciaisDoNome(this.nome()));

  protected readonly vm = computed(() => {
    const relatorio = this.relatorio();
    if (!relatorio || relatorio.meses.length === 0) return null;

    const { meses, custosFixos, precoPremium, liquidoPorAssinante } = relatorio;
    const atual = meses[meses.length - 1];
    const anterior = meses.length > 1 ? meses[meses.length - 2] : null;
    const custosTotal = custosFixos.reduce((soma, custo) => soma + custo.valor, 0);
    const equilibrio = pontoDeEquilibrio(custosTotal, liquidoPorAssinante);
    const escala = Math.max(atual.assinantes, equilibrio);
    const diferenca = anterior ? atual.assinantes - anterior.assinantes : null;

    return {
      mesAtual: `${MESES[atual.mes - 1]} de ${atual.ano}`,
      assinantes: atual.assinantes,
      variacao:
        diferenca === null ? null : `${diferenca >= 0 ? '+' : ''}${diferenca} em relação ao mês anterior`,
      receita: atual.receita,
      custos: atual.custos,
      lucro: atual.lucro,
      margem: atual.receita > 0 ? this.decimais((atual.lucro / atual.receita) * 100, 1) : '0,0',
      precoPremium,
      liquido: liquidoPorAssinante,
      custosTotal,
      pontoEquilibrio: equilibrio,
      divisao: this.decimais(custosTotal / liquidoPorAssinante, 2),
      vezes: equilibrio > 0 ? this.decimais(atual.assinantes / equilibrio, 1) : '0,0',
      acimaDoEquilibrio: atual.assinantes >= equilibrio,
      faltam: Math.max(0, equilibrio - atual.assinantes),
      barraPreenchida: escala > 0 ? (atual.assinantes / escala) * 100 : 0,
      barraMarcador: escala > 0 ? (equilibrio / escala) * 100 : 0,
      custosFixos: custosFixos.map((custo) => ({
        ...custo,
        pct: custosTotal > 0 ? (custo.valor / custosTotal) * 100 : 0,
      })),
      tabela: [...meses].reverse().map((mes) => ({
        rotulo: `${MESES_CURTOS[mes.mes - 1]}/${mes.ano}`,
        assinantes: mes.assinantes,
        receita: mes.receita,
        custos: mes.custos,
        lucro: mes.lucro,
        positivo: mes.lucro >= 0,
        gateway: mes.gateway,
      })),
      grafico: this.montarGrafico(meses, custosTotal),
    };
  });

  constructor() {
    this.relatorioService.obter().subscribe((relatorio) => this.relatorio.set(relatorio));
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  private decimais(valor: number, casas: number): string {
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }

  private montarGrafico(meses: MesRelatorio[], custos: number) {
    const g = GRAFICO;
    const areaLargura = g.largura - g.esquerda - g.direita;
    const areaAltura = g.altura - g.topo - g.base;

    const maior = Math.max(custos, ...meses.map((mes) => mes.receita));
    const passo = maior <= 1000 ? 200 : maior <= 2500 ? 500 : 1000;
    const eixoMax = Math.max(passo, Math.ceil(maior / passo) * passo);
    const yDe = (valor: number) => g.topo + areaAltura * (1 - valor / eixoMax);
    const fatia = areaLargura / meses.length;

    const marcas: MarcaEixo[] = [];
    for (let valor = 0; valor <= eixoMax; valor += passo) {
      marcas.push({ y: yDe(valor), rotulo: String(valor) });
    }

    const barras: BarraGrafico[] = meses.map((mes, indice) => {
      const x = g.esquerda + indice * fatia + (fatia - g.larguraBarra) / 2;
      return {
        x,
        y: yDe(mes.receita),
        largura: g.larguraBarra,
        altura: areaAltura * (mes.receita / eixoMax),
        centro: x + g.larguraBarra / 2,
        rotulo: MESES_CURTOS[mes.mes - 1],
        valor: `R$ ${Math.round(mes.receita)}`,
      };
    });

    return {
      largura: g.largura,
      altura: g.altura,
      xInicio: g.esquerda,
      xFim: g.largura - g.direita,
      yRotulo: g.topo + areaAltura + 20,
      yCustos: yDe(custos),
      marcas,
      barras,
      descricao: `Gráfico de barras da receita dos últimos ${meses.length} meses, com uma linha tracejada nos custos fixos de ${this.moeda(custos)}.`,
    };
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { Subscription, finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { formatarData } from '../../core/despesas/parcelas.util';
import { Parcela } from '../../core/models/parcela.model';
import { ParcelasService } from '../../core/parcelas/parcelas.service';
import { StatusParcela, diasDoMes, hojeIso, statusDaParcela } from '../../core/parcelas/vencimentos.util';

type FiltroStatus = 'todas' | StatusParcela;

const ROTULOS_STATUS: Record<StatusParcela, string> = {
  paga: 'Paga',
  atrasada: 'Atrasada',
  a_vencer: 'A vencer',
  pendente: 'Pendente',
};

const CLASSES_BADGE: Record<StatusParcela, string> = {
  paga: 'bg-[#A7B88F]/30 text-[#5F7048]',
  atrasada: 'bg-[#D98F86]/40 text-[#8F3A30]',
  a_vencer: 'bg-[#E6C579]/35 text-[#8A6A1E]',
  pendente: 'bg-bege/50 text-carvao/80',
};

// Parcelas de todas as despesas, organizadas por mês de vencimento (a API devolve um mês por vez).
@Component({
  selector: 'app-parcelas',
  standalone: true,
  templateUrl: './parcelas.page.html',
})
export class ParcelasPage {
  private readonly parcelasService = inject(ParcelasService);
  private pedido?: Subscription;

  protected readonly hoje = hojeIso();
  protected readonly filtros: { valor: FiltroStatus; rotulo: string }[] = [
    { valor: 'todas', rotulo: 'Todas' },
    { valor: 'atrasada', rotulo: 'Atrasadas' },
    { valor: 'a_vencer', rotulo: 'A vencer' },
    { valor: 'pendente', rotulo: 'Pendentes' },
    { valor: 'paga', rotulo: 'Pagas' },
  ];

  protected readonly parcelas = signal<Parcela[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly mes = signal({ ano: new Date().getFullYear(), mes: new Date().getMonth() + 1 });
  protected readonly diaSelecionado = signal<string | null>(null);
  protected readonly filtroStatus = signal<FiltroStatus>('todas');

  protected readonly rotuloMes = computed(() => {
    const { ano, mes } = this.mes();
    const texto = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  });

  protected readonly noMesAtual = computed(() => {
    const agora = new Date();
    return this.mes().ano === agora.getFullYear() && this.mes().mes === agora.getMonth() + 1;
  });

  // A API já devolve só o mês aberto; o filtro por prefixo é uma segurança extra
  private readonly doMes = computed(() => {
    const { ano, mes } = this.mes();
    const prefixo = `${ano}-${String(mes).padStart(2, '0')}-`;
    return this.parcelas().filter((p) => p.vencimento.startsWith(prefixo));
  });

  /** Dias do mês, com a quantidade de parcelas que vencem em cada um. */
  protected readonly dias = computed(() => {
    const contagem = new Map<string, number>();
    for (const parcela of this.doMes()) {
      contagem.set(parcela.vencimento, (contagem.get(parcela.vencimento) ?? 0) + 1);
    }
    const { ano, mes } = this.mes();
    return diasDoMes(ano, mes).map((dia) => ({ ...dia, quantidade: contagem.get(dia.iso) ?? 0 }));
  });

  protected readonly resumo = computed(() => {
    let total = 0;
    let pago = 0;
    let atrasadas = 0;

    for (const parcela of this.doMes()) {
      total += parcela.valor;
      if (parcela.paga) pago += parcela.valor;
      else if (this.status(parcela) === 'atrasada') atrasadas++;
    }
    const arredondar = (valor: number) => Math.round(valor * 100) / 100;
    return { total: arredondar(total), pago: arredondar(pago), aPagar: arredondar(total - pago), atrasadas };
  });

  protected readonly percentualPago = computed(() => {
    const { total, pago } = this.resumo();
    if (total <= 0) return 0;

    return Math.round((pago / total) * 100);
  });

  protected readonly visiveis = computed(() => {
    const dia = this.diaSelecionado();
    const filtro = this.filtroStatus();

    return this.doMes()
      .filter((p) => dia === null || p.vencimento === dia)
      .filter((p) => filtro === 'todas' || this.status(p) === filtro)
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id - b.id);
  });

  constructor() {
    this.carregar();
  }

  /** Busca as parcelas do mês aberto. Se a pessoa trocar de mês rápido, só vale a última resposta. */
  private carregar(): void {
    this.pedido?.unsubscribe();
    this.carregando.set(true);
    this.erro.set(null);
    this.parcelas.set([]);

    const { ano, mes } = this.mes();
    this.pedido = this.parcelasService
      .listarDoMes(ano, mes)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.parcelas.set(lista),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  // ---------- Navegação ----------
  protected mesAnterior(): void {
    this.mes.update(({ ano, mes }) => (mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 }));
    this.diaSelecionado.set(null);
    this.carregar();
  }

  protected proximoMes(): void {
    this.mes.update(({ ano, mes }) => (mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 }));
    this.diaSelecionado.set(null);
    this.carregar();
  }

  protected irParaHoje(): void {
    const agora = new Date();
    this.mes.set({ ano: agora.getFullYear(), mes: agora.getMonth() + 1 });
    this.diaSelecionado.set(null);
    this.carregar();
  }

  protected selecionarDia(iso: string): void {
    this.diaSelecionado.update((atual) => (atual === iso ? null : iso));
  }

  protected mudarFiltro(valor: FiltroStatus): void {
    this.filtroStatus.set(valor);
  }

  // ---------- Pagamento ----------
  protected alterarPagamento(parcela: Parcela, paga: boolean): void {
    if (this.processando() !== null) return;
    this.processando.set(parcela.id);
    this.erro.set(null);

    this.parcelasService
      .definirPagamento(parcela.id, paga)
      .pipe(finalize(() => this.processando.set(null)))
      .subscribe({
        next: (atualizada) =>
          this.parcelas.update((lista) =>
            lista.map((p) => (p.id === atualizada.id ? { ...p, paga: atualizada.paga } : p)),
          ),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  // ---------- Apresentação ----------
  protected status(parcela: Parcela): StatusParcela {
    return statusDaParcela(parcela, this.hoje);
  }

  protected rotuloStatus(parcela: Parcela): string {
    return ROTULOS_STATUS[this.status(parcela)];
  }

  protected classeBadge(parcela: Parcela): string {
    return CLASSES_BADGE[this.status(parcela)];
  }

  protected classeCartao(parcela: Parcela): string {
    return this.status(parcela) === 'atrasada'
      ? 'border-[#D98F86]/50 bg-[#D98F86]/15'
      : 'border-bege/40 bg-white/60';
  }


  protected classeDia(iso: string, quantidade: number): string {
    const selecionado = iso === this.diaSelecionado();

    if (selecionado) {
      return 'border-[#A98255] bg-[#A98255] text-white shadow-sm';
    }

    if (quantidade > 0) {
      return 'border-[#B58B57] bg-transparent text-carvao hover:bg-[#F5EFE6]';
    }

    if (iso === this.hoje) {
      return 'border-bege/70 bg-bege/20 text-carvao hover:bg-areia';
    }

    return 'border-transparent bg-transparent text-carvao/75 hover:border-bege/70 hover:bg-areia';
  }


  protected classeFiltro(valor: FiltroStatus): string {
    return valor === this.filtroStatus()
      ? 'bg-carvao text-white'
      : 'bg-white/60 text-carvao/80 hover:bg-areia';
  }

  protected textoVencimento(parcela: Parcela): string {
    const data = formatarData(parcela.vencimento);
    switch (this.status(parcela)) {
      case 'paga':
        return `Vencimento em ${data}`;
      case 'atrasada':
        return `Vencida em ${data}`;
      default:
        return parcela.vencimento === this.hoje ? 'Vence hoje' : `Vence em ${data}`;
    }
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }


  protected parcelasDoDia(iso: string): Parcela[] {
    return this.doMes()
      .filter((parcela) => parcela.vencimento === iso)
      .sort((a, b) => a.id - b.id);
  }

  protected textoTooltipDia(iso: string): string {
    const parcelas = this.parcelasDoDia(iso);

    if (parcelas.length === 0) {
      return 'Nenhum vencimento neste dia';
    }

    const detalhes = parcelas.map((parcela) =>
      `${parcela.descricao} — ${this.moeda(parcela.valor)}`
    );

    const total = parcelas.reduce((soma, parcela) => soma + parcela.valor, 0);

    return [
      `${parcelas.length} ${parcelas.length === 1 ? 'vencimento' : 'vencimentos'}`,
      ...detalhes,
      `Total: ${this.moeda(total)}`,
    ].join('\n');
  }

  protected formatarDiaSelecionado(iso: string): string {
    return formatarData(iso);
  }

}

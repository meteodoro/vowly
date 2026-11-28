import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { formatarDiaMes, formatarHora, ordenarCompromissos } from '../../core/agenda/agenda.util';
import { CompromissosService } from '../../core/agenda/compromissos.service';
import { ResumoFinanceiroApi } from '../../core/api/dashboard-api.model';
import { mensagemDeErro } from '../../core/api/erros.util';
import { dataDeIso } from '../../core/casamento/casamento.util';
import { DadosCasamentoService } from '../../core/casamento/dados-casamento.service';
import { formatarData } from '../../core/despesas/parcelas.util';
import { PLANOS } from '../../core/assinatura/planos';
import { DadosCasamento } from '../../core/models/dados-casamento.model';
import { Compromisso } from '../../core/models/compromisso.model';
import { Parcela } from '../../core/models/parcela.model';
import { PerfilService } from '../../core/perfil/perfil.service';
import { ParcelasService } from '../../core/parcelas/parcelas.service';
import { StatusParcela, hojeIso, statusDaParcela } from '../../core/parcelas/vencimentos.util';
import { ResumoService } from '../../core/resumo/resumo.service';
import { distribuirCategorias } from '../../core/resumo/resumo.util';
import { CasamentoModal } from '../casamento/casamento.modal';
import { AvisosCampainha } from '../shell/avisos/avisos-campainha';

interface ParcelaResumo {
  descricao: string;
  vencimento: string;
  valor: number;
  cor: string;
}

interface CompromissoResumo {
  titulo: string;
  quando: string;
  local: string;
  icone: 'calendario' | 'coracao';
}

const COR_PARCELA: Record<StatusParcela, string> = {
  atrasada: '#D98F86',
  a_vencer: '#BB8B44',
  pendente: '#A7B88F',
  paga: '#A7B88F',
};

const CORES_CATEGORIAS = ['#B88B44', '#A7B88F', '#D98F86', '#D9C9B3'];

// Tela inicial: resumo do orçamento, próximas parcelas e compromissos.
// Os totais financeiros vêm da API (GET /dashboard/resumo); as listas vêm de parcelas e compromissos.
@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink, CasamentoModal, AvisosCampainha],
  templateUrl: './inicio.page.html',
})
export class InicioPage {
  private readonly router = inject(Router);
  private readonly resumoService = inject(ResumoService);
  private readonly parcelasService = inject(ParcelasService);
  private readonly compromissosService = inject(CompromissosService);
  private readonly casamentoService = inject(DadosCasamentoService);
  private readonly perfilService = inject(PerfilService);

  private readonly hoje = hojeIso();

  /** Benefícios do Premium, os mesmos da tela de planos. */
  protected readonly beneficiosPremium = PLANOS.find((plano) => plano.id === 'premium')?.beneficios ?? [];

  // ---------- Dados do casamento ----------
  protected readonly casamento = this.casamentoService.casamento;
  protected readonly nome = this.perfilService.nome;
  protected readonly dataCasamento = computed(() => dataDeIso(this.casamento().data));
  protected readonly local = computed(() => ({ nome: this.casamento().localNome, cidade: this.casamento().cidade }));
  protected readonly orcamento = computed(() => this.casamento().orcamento);

  // Edição dos dados do casamento (botão "Editar" do card "Seu casamento").
  protected readonly editandoCasamento = signal(false);
  protected readonly salvandoCasamento = signal(false);
  protected readonly erroCasamento = signal<string | null>(null);

  // ---------- Dados carregados ----------
  private readonly resumo = signal<ResumoFinanceiroApi | null>(null);
  private readonly parcelasBase = signal<Parcela[]>([]);
  private readonly compromissosBase = signal<Compromisso[]>([]);

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  // ---------- Resumo financeiro (calculado na API) ----------
  protected readonly comprometido = computed(() => this.resumo()?.comprometido ?? 0);
  protected readonly pago = computed(() => this.resumo()?.pago ?? 0);
  protected readonly aPagar = computed(() => this.resumo()?.aPagar ?? 0);
  protected readonly emPagamento = computed(() => this.resumo()?.emPagamento ?? 0);
  protected readonly naoIniciado = computed(() => this.resumo()?.naoIniciado ?? 0);

  protected readonly comprometidoPct = computed(() => Math.round(this.resumo()?.percentual ?? 0));
  protected readonly pagoPct = computed(() => this.percentual(this.pago()));
  protected readonly aPagarPct = computed(() => this.percentual(this.aPagar()));

  /** Percentual do anel de progresso: nunca passa de 100, mesmo estourando o orçamento. */
  protected readonly anelPct = computed(() => Math.min(100, this.comprometidoPct()));

  /** Nível de alerta calculado pela API: Normal, Atencao (a partir de 90%) ou Estourado. */
  protected readonly alerta = computed(() => this.resumo()?.alerta ?? 'Normal');

  /** Quanto passou do orçamento (só tem valor quando o alerta é Estourado). */
  protected readonly excedente = computed(() => Math.max(0, -(this.resumo()?.saldo ?? 0)));

  // ---------- Listas ----------
  /** As 3 próximas parcelas por pagar (as atrasadas vêm primeiro). */
  protected readonly parcelas = computed<ParcelaResumo[]>(() =>
    this.parcelasBase()
      .filter((p) => !p.paga)
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id - b.id)
      .slice(0, 3)
      .map((p) => ({
        descricao: `${p.descricao} – ${p.numero}ª parcela`,
        vencimento: formatarData(p.vencimento),
        valor: p.valor,
        cor: COR_PARCELA[statusDaParcela(p, this.hoje)],
      })),
  );

  /** Os 2 próximos compromissos ainda não concluídos. */
  protected readonly compromissos = computed<CompromissoResumo[]>(() =>
    this.compromissosBase()
      .filter((c) => !c.concluido && c.data >= this.hoje)
      .sort(ordenarCompromissos)
      .slice(0, 2)
      .map((c, indice) => {
        const hora = formatarHora(c.hora);
        const dia = formatarDiaMes(c.data);
        return {
          titulo: c.titulo,
          quando: hora ? `${dia} • ${hora}` : dia,
          local: c.local ?? '',
          icone: indice === 0 ? 'calendario' : 'coracao',
        };
      }),
  );

  protected readonly categorias = computed(() =>
    distribuirCategorias(this.resumo()?.porCategoria ?? []).map((fatia, indice) => ({
      nome: fatia.nome,
      percentual: fatia.percentual,
      cor: CORES_CATEGORIAS[indice] ?? CORES_CATEGORIAS[CORES_CATEGORIAS.length - 1],
    })),
  );

  /** Fatias do gráfico de rosca (o círculo usa pathLength=100, então o percentual vale direto). */
  protected readonly segmentos = computed(() => {
    let acumulado = 0;
    return this.categorias().map((categoria) => {
      const segmento = {
        ...categoria,
        tracejado: `${categoria.percentual} ${100 - categoria.percentual}`,
        deslocamento: -acumulado,
      };
      acumulado += categoria.percentual;
      return segmento;
    });
  });

  protected readonly dataFormatada = computed(() =>
    this.dataCasamento().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }),
  );

  protected readonly diaDaSemana = computed(() => {
    const dia = this.dataCasamento().toLocaleDateString('pt-BR', { weekday: 'long' });
    return dia.charAt(0).toUpperCase() + dia.slice(1);
  });

  constructor() {
    forkJoin({
      resumo: this.resumoService.obter(),
      parcelas: this.parcelasService.listar(),
      compromissos: this.compromissosService.listar(),
    })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: ({ resumo, parcelas, compromissos }) => {
          this.resumo.set(resumo);
          this.parcelasBase.set(parcelas);
          this.compromissosBase.set(compromissos);
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  protected abrirEdicaoCasamento(): void {
    this.erroCasamento.set(null);
    this.editandoCasamento.set(true);
  }

  protected fecharEdicaoCasamento(): void {
    if (this.salvandoCasamento()) return;
    this.editandoCasamento.set(false);
  }

  protected salvarCasamento(dados: DadosCasamento): void {
    if (this.salvandoCasamento()) return;
    this.salvandoCasamento.set(true);
    this.erroCasamento.set(null);

    this.casamentoService
      .salvar(dados)
      .pipe(finalize(() => this.salvandoCasamento.set(false)))
      .subscribe({
        next: () => {
          this.editandoCasamento.set(false);
          // O orçamento mudou: os percentuais e o alerta precisam ser recalculados pela API.
          this.recarregarResumo();
        },
        error: (erro: unknown) => this.erroCasamento.set(mensagemDeErro(erro)),
      });
  }

  protected novaDespesa(): void {
    // A tela de despesas abre o modal ao receber ?nova=1.
    void this.router.navigate(['/despesas'], { queryParams: { nova: 1 } });
  }

  private recarregarResumo(): void {
    this.resumoService.obter().subscribe({
      next: (resumo) => this.resumo.set(resumo),
      error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
    });
  }

  private percentual(valor: number): number {
    const total = this.orcamento();
    return total > 0 ? Math.round((valor / total) * 100) : 0;
  }
}

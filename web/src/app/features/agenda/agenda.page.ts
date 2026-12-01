import { NgTemplateOutlet} from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { formatarDiaMes, formatarHora, ordenarCompromissos, rotuloDia } from '../../core/agenda/agenda.util';
import { CompromissosService } from '../../core/agenda/compromissos.service';
import { Compromisso, DadosCompromisso } from '../../core/models/compromisso.model';
import { diasDoMes, hojeIso, somarDias } from '../../core/parcelas/vencimentos.util';
import { CompromissoModal } from './compromisso.modal';


type Visao = 'calendario' | 'lista';

interface CelulaDia {
  iso: string | null;
  dia: number | null;
  quantidade: number;
  pendentes: number;
}

// Agenda de compromissos do casamento, em calendário ou em lista.
@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [NgTemplateOutlet, CompromissoModal ],
  templateUrl: './agenda.page.html',
})
export class AgendaPage {
  private readonly compromissosService = inject(CompromissosService);

  protected readonly hoje = hojeIso();
  protected readonly semana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

  protected readonly compromissos = signal<Compromisso[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly visao = signal<Visao>('calendario');
  protected readonly mes = signal({ ano: new Date().getFullYear(), mes: new Date().getMonth() + 1 });
  protected readonly diaSelecionado = signal<string | null>(null);

  protected readonly modalAberto = signal(false);
  protected readonly emEdicao = signal<Compromisso | null>(null);
  protected readonly dataInicial = signal('');
  protected readonly salvando = signal(false);
  protected readonly erroModal = signal<string | null>(null);

  protected readonly rotuloMes = computed(() => {
    const { ano, mes } = this.mes();
    const texto = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  });

  protected readonly noMesAtual = computed(() => {
    const agora = new Date();
    return this.mes().ano === agora.getFullYear() && this.mes().mes === agora.getMonth() + 1;
  });

  private readonly doMes = computed(() => {
    const { ano, mes } = this.mes();
    const prefixo = `${ano}-${String(mes).padStart(2, '0')}-`;
    return this.compromissos().filter((c) => c.data.startsWith(prefixo));
  });

  /** Células do calendário: espaços vazios até o 1º dia da semana, depois os dias do mês. */
  protected readonly celulas = computed(() => {
    const { ano, mes } = this.mes();
    const porDia = new Map<string, Compromisso[]>();
    for (const compromisso of this.doMes()) {
      porDia.set(compromisso.data, [...(porDia.get(compromisso.data) ?? []), compromisso]);
    }

    const vazias = new Date(ano, mes - 1, 1).getDay();
    const celulas: CelulaDia[] = Array.from({ length: vazias }, () => ({
      iso: null,
      dia: null,
      quantidade: 0,
      pendentes: 0,
    }));

    for (const dia of diasDoMes(ano, mes)) {
      const itens = porDia.get(dia.iso) ?? [];
      celulas.push({
        iso: dia.iso,
        dia: dia.dia,
        quantidade: itens.length,
        pendentes: itens.filter((c) => !c.concluido).length,
      });
    }
    return celulas;
  });

  protected readonly painelTitulo = computed(() => {
    const dia = this.diaSelecionado();
    return dia ? rotuloDia(dia) : 'Próximos 7 dias';
  });

  /** Compromissos do dia escolhido ou, sem dia escolhido, dos próximos 7 dias. */
  protected readonly painelItens = computed(() => {
    const dia = this.diaSelecionado();
    const fim = somarDias(this.hoje, 7);

    return this.compromissos()
      .filter((c) => (dia ? c.data === dia : c.data >= this.hoje && c.data <= fim))
      .sort(ordenarCompromissos);
  });

  /** Compromissos do mês agrupados por dia, para o modo lista. */
  protected readonly grupos = computed(() => {
    const mapa = new Map<string, Compromisso[]>();
    for (const compromisso of [...this.doMes()].sort(ordenarCompromissos)) {
      mapa.set(compromisso.data, [...(mapa.get(compromisso.data) ?? []), compromisso]);
    }
    return [...mapa].map(([iso, itens]) => ({ iso, rotulo: rotuloDia(iso), itens }));
  });

  constructor() {
    this.compromissosService
      .listar()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.compromissos.set(lista),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  // ---------- Navegação ----------
  protected mudarVisao(visao: Visao): void {
    this.visao.set(visao);
  }

  protected mesAnterior(): void {
    this.mes.update(({ ano, mes }) => (mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 }));
    this.diaSelecionado.set(null);
  }

  protected proximoMes(): void {
    this.mes.update(({ ano, mes }) => (mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 }));
    this.diaSelecionado.set(null);
  }

  protected irParaHoje(): void {
    const agora = new Date();
    this.mes.set({ ano: agora.getFullYear(), mes: agora.getMonth() + 1 });
    this.diaSelecionado.set(null);
  }

  protected selecionarDia(iso: string | null): void {
    if (!iso) return;
    this.diaSelecionado.update((atual) => (atual === iso ? null : iso));
  }

  // ---------- Cadastro e edição ----------
  protected abrirNovo(): void {
    const { ano, mes } = this.mes();
    const padrao = this.noMesAtual() ? this.hoje : `${ano}-${String(mes).padStart(2, '0')}-01`;

    this.emEdicao.set(null);
    this.dataInicial.set(this.diaSelecionado() ?? padrao);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected editar(compromisso: Compromisso): void {
    this.emEdicao.set(compromisso);
    this.dataInicial.set(compromisso.data);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    if (this.salvando()) return;
    this.modalAberto.set(false);
  }

  protected salvar(dados: DadosCompromisso): void {
    this.erroModal.set(null);
    this.salvando.set(true);

    const edicao = this.emEdicao();
    const requisicao = edicao
      ? this.compromissosService.atualizar(edicao, dados)
      : this.compromissosService.criar(dados);

    requisicao.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: (compromisso) => {
        this.compromissos.update((lista) =>
          edicao ? lista.map((c) => (c.id === compromisso.id ? compromisso : c)) : [...lista, compromisso],
        );
        this.modalAberto.set(false);
        this.irParaData(compromisso.data);
      },
      error: (erro: unknown) => this.erroModal.set(mensagemDeErro(erro)),
    });
  }

  protected excluir(): void {
    const edicao = this.emEdicao();
    if (!edicao) return;

    this.erroModal.set(null);
    this.salvando.set(true);

    this.compromissosService
      .excluir(edicao.id)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.compromissos.update((lista) => lista.filter((c) => c.id !== edicao.id));
          this.modalAberto.set(false);
        },
        error: (erro: unknown) => this.erroModal.set(mensagemDeErro(erro)),
      });
  }

  protected alternarConclusao(compromisso: Compromisso): void {
    if (this.processando() !== null) return;
    this.processando.set(compromisso.id);
    this.erro.set(null);

    this.compromissosService
      .definirConclusao(compromisso, !compromisso.concluido)
      .pipe(finalize(() => this.processando.set(null)))
      .subscribe({
        next: (atualizado) =>
          this.compromissos.update((lista) => lista.map((c) => (c.id === atualizado.id ? atualizado : c))),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  // ---------- Apresentação ----------
  protected quando(compromisso: Compromisso): string {
    const hora = formatarHora(compromisso.hora);
    const dia = formatarDiaMes(compromisso.data);
    return hora ? `${dia} • ${hora}` : dia;
  }

  protected classeDia(celula: CelulaDia): string {
    if (!celula.iso) return '';
    if (celula.iso === this.diaSelecionado()) return 'border-dourado bg-dourado text-white';

    const borda = celula.quantidade > 0 ? 'border-dourado' : 'border-transparent';
    if (celula.iso === this.hoje) return `${borda} bg-bege/60 text-carvao`;
    return `${borda} text-carvao/80 hover:bg-areia`;
  }

  protected classePonto(celula: CelulaDia): string {
    if (celula.quantidade === 0) return 'opacity-0';
    if (celula.iso === this.diaSelecionado()) return 'bg-white';
    return celula.pendentes > 0 ? 'bg-dourado' : 'bg-[#8F9A7E]';
  }

  private irParaData(iso: string): void {
    const [ano, mes] = iso.split('-').map(Number);
    this.mes.set({ ano, mes });
    this.diaSelecionado.set(iso);
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AssinaturaService } from '../../core/assinatura/assinatura.service';
import { DadosTarefa, IdEtapa, Tarefa } from '../../core/models/tarefa.model';
import { hojeIso } from '../../core/parcelas/vencimentos.util';
import { ETAPAS } from '../../core/tarefas/checklist-pronto';
import {
  SituacaoTarefa,
  ordenarNaEtapa,
  ordenarTarefas,
  rotuloDoPrazo,
  situacaoDaTarefa,
} from '../../core/tarefas/tarefas.util';
import { TarefasService } from '../../core/tarefas/tarefas.service';
import { TarefaModal } from './tarefa.modal';

type Filtro = 'todas' | 'pendentes' | 'atrasadas' | 'concluidas';

const CLASSE_PRAZO: Record<SituacaoTarefa, string> = {
  atrasada: 'bg-[#D98F86]/25 text-[#A8564C]',
  proxima: 'bg-[#E6C579]/40 text-[#8A6A1E]',
  futura: 'bg-bege/40 text-carvao/70',
  sem_prazo: '',
  concluida: 'bg-bege/40 text-carvao/60',
};

interface GrupoEtapa {
  /** Id da etapa; null é o card "Outras tarefas". */
  id: IdEtapa | null;
  chave: string;
  titulo: string;
  periodo: string | null;
  /** Tarefas mostradas agora (já com o filtro aplicado). */
  tarefas: Tarefa[];
  /** Totais da etapa inteira, sem filtro, para o progresso do card. */
  total: number;
  concluidas: number;
  percentual: number;
}

// Checklist de tarefas do casamento. Recurso exclusivo do plano Premium.
@Component({
  selector: 'app-tarefas',
  standalone: true,
  imports: [RouterLink, TarefaModal],
  templateUrl: './tarefas.page.html',
})
export class TarefasPage {
  private readonly assinaturaService = inject(AssinaturaService);
  private readonly tarefasService = inject(TarefasService);

  private readonly hoje = hojeIso();

  protected readonly premium = signal(false);
  protected readonly tarefas = signal<Tarefa[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly filtro = signal<Filtro>('todas');
  protected readonly novoTitulo = signal('');
  protected readonly adicionando = signal(false);

  protected readonly aplicando = signal(false);
  protected readonly mensagemSucesso = signal<string | null>(null);
  /** Chaves dos cards que a pessoa abriu. Todos começam fechados. */
  private readonly abertas = signal<ReadonlySet<string>>(new Set());

  protected readonly modalAberto = signal(false);
  protected readonly etapaNova = signal<IdEtapa | null>(null);
  protected readonly emEdicao = signal<Tarefa | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erroModal = signal<string | null>(null);

  protected readonly total = computed(() => this.tarefas().length);
  protected readonly concluidas = computed(() => this.tarefas().filter((t) => t.concluida).length);
  protected readonly atrasadas = computed(
    () => this.tarefas().filter((t) => situacaoDaTarefa(t, this.hoje) === 'atrasada').length,
  );
  protected readonly percentual = computed(() =>
    this.total() === 0 ? 0 : Math.round((this.concluidas() / this.total()) * 100),
  );

  protected readonly filtros = computed<{ valor: Filtro; rotulo: string }[]>(() => [
    { valor: 'todas', rotulo: `Todas (${this.total()})` },
    { valor: 'pendentes', rotulo: `Pendentes (${this.total() - this.concluidas()})` },
    { valor: 'atrasadas', rotulo: `Atrasadas (${this.atrasadas()})` },
    { valor: 'concluidas', rotulo: `Concluídas (${this.concluidas()})` },
  ]);

  /** Só o checklist pronto (ou tarefas com etapa) esconde o convite para usá-lo. */
  protected readonly temChecklist = computed(() => this.tarefas().some((t) => t.etapa !== null));

  private readonly filtradas = computed(() => {
    const filtro = this.filtro();
    return this.tarefas().filter((t) => {
      if (filtro === 'pendentes') return !t.concluida;
      if (filtro === 'concluidas') return t.concluida;
      if (filtro === 'atrasadas') return situacaoDaTarefa(t, this.hoje) === 'atrasada';
      return true;
    });
  });

  /** Um card por etapa, na ordem do checklist, e por último "Outras tarefas". Cards sem tarefas a mostrar somem. */
  protected readonly grupos = computed<GrupoEtapa[]>(() => {
    const todas = this.tarefas();
    const filtradas = this.filtradas();
    const definicoes: { id: IdEtapa | null; titulo: string; periodo: string | null }[] = [
      ...ETAPAS.map((etapa) => ({ id: etapa.id, titulo: etapa.titulo, periodo: etapa.periodo })),
      { id: null, titulo: 'Outras tarefas', periodo: null },
    ];

    return definicoes
      .map((definicao) => {
        const dela = todas.filter((t) => t.etapa === definicao.id);
        const concluidas = dela.filter((t) => t.concluida).length;
        return {
          ...definicao,
          chave: definicao.id ?? 'outras',
          tarefas: filtradas
            .filter((t) => t.etapa === definicao.id)
            .sort(definicao.id === null ? ordenarTarefas : ordenarNaEtapa),
          total: dela.length,
          concluidas,
          percentual: dela.length === 0 ? 0 : Math.round((concluidas / dela.length) * 100),
        };
      })
      .filter((grupo) => grupo.tarefas.length > 0);
  });

  constructor() {
    this.assinaturaService.obter().subscribe({
      next: (assinatura) => {
        const premium = assinatura.plano === 'premium';
        this.premium.set(premium);
        if (premium) this.carregar();
        else this.carregando.set(false);
      },
      error: (erro: unknown) => {
        this.erro.set(mensagemDeErro(erro));
        this.carregando.set(false);
      },
    });
  }

  private carregar(): void {
    this.tarefasService
      .listar()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.tarefas.set(lista),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  /** Marca ou desmarca a tarefa como concluída. */
  protected alternar(tarefa: Tarefa): void {
    if (this.processando() !== null) return;
    this.processando.set(tarefa.id);
    this.erro.set(null);

    this.tarefasService
      .definirConclusao(tarefa.id, !tarefa.concluida)
      .pipe(finalize(() => this.processando.set(null)))
      .subscribe({
        next: (atualizada) => this.tarefas.update((lista) => lista.map((t) => (t.id === atualizada.id ? atualizada : t))),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  /** Adiciona uma tarefa só com o nome (Enter no campo de cima); prazo e responsável podem vir depois. */
  protected adicionarRapido(evento: Event): void {
    evento.preventDefault();
    const titulo = this.novoTitulo().trim();
    if (!titulo || this.adicionando()) return;

    this.adicionando.set(true);
    this.erro.set(null);

    this.tarefasService
      .criar({ titulo, prazo: null, responsavel: null, etapa: null })
      .pipe(finalize(() => this.adicionando.set(false)))
      .subscribe({
        next: (nova) => {
          this.tarefas.update((lista) => [...lista, nova]);
          this.novoTitulo.set('');
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  /** Cria as tarefas do checklist pronto, com prazos a partir da data do casamento. */
  protected aplicarChecklist(): void {
    if (this.aplicando()) return;
    this.aplicando.set(true);
    this.erro.set(null);
    this.mensagemSucesso.set(null);

    this.tarefasService
      .dataDoCasamento()
      .pipe(
        switchMap((data) => this.tarefasService.aplicarChecklistPronto(data)),
        finalize(() => this.aplicando.set(false)),
      )
      .subscribe({
        next: (criadas) => {
          this.tarefas.update((lista) => [...lista, ...criadas]);
          const semPrazo = criadas.filter((t) => t.prazo === null).length;
          this.mensagemSucesso.set(
            criadas.length === 0
              ? 'Todas as tarefas do checklist pronto já estavam na sua lista.'
              : `${criadas.length} tarefas adicionadas.` +
              (semPrazo > 0 ? ` ${semPrazo} entraram sem prazo, porque a data delas já passou.` : ''),
          );
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  /** Com um filtro ativo os cards ficam abertos, para o resultado aparecer sem precisar clicar. */
  protected estaAberta(chave: string): boolean {
    return this.filtro() !== 'todas' || this.abertas().has(chave);
  }

  protected alternarEtapa(chave: string): void {
    this.abertas.update((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(chave)) novo.add(chave);
      return novo;
    });
  }

  protected abrirNova(etapa: IdEtapa | null = null): void {
    this.etapaNova.set(etapa);
    this.emEdicao.set(null);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected abrirEdicao(tarefa: Tarefa): void {
    this.etapaNova.set(null);
    this.emEdicao.set(tarefa);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    if (this.salvando()) return;
    this.modalAberto.set(false);
  }

  protected salvar(dados: DadosTarefa): void {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erroModal.set(null);

    const atual = this.emEdicao();
    const chamada = atual ? this.tarefasService.atualizar(atual.id, dados) : this.tarefasService.criar(dados);

    chamada.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: (salva) => {
        this.tarefas.update((lista) => (atual ? lista.map((t) => (t.id === salva.id ? salva : t)) : [...lista, salva]));
        this.modalAberto.set(false);
      },
      error: (erro: unknown) => this.erroModal.set(mensagemDeErro(erro)),
    });
  }

  protected excluir(): void {
    const atual = this.emEdicao();
    if (!atual || this.salvando()) return;
    this.salvando.set(true);
    this.erroModal.set(null);

    this.tarefasService
      .excluir(atual.id)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.tarefas.update((lista) => lista.filter((t) => t.id !== atual.id));
          this.modalAberto.set(false);
        },
        error: (erro: unknown) => this.erroModal.set(mensagemDeErro(erro)),
      });
  }

  protected situacao(tarefa: Tarefa): SituacaoTarefa {
    return situacaoDaTarefa(tarefa, this.hoje);
  }

  protected classePrazo(tarefa: Tarefa): string {
    return CLASSE_PRAZO[this.situacao(tarefa)];
  }

  protected rotuloPrazo(prazo: string): string {
    return rotuloDoPrazo(prazo, this.hoje);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

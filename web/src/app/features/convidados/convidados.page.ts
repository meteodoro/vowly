import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import {
  GRUPOS,
  STATUS,
  classeDoStatus,
  normalizar,
  pessoasDoConvite,
  rotuloDoGrupo,
} from '../../core/convidados/convidados.util';
import { ConvidadosService } from '../../core/convidados/convidados.service';
import { Convidado, DadosConvidado, GrupoConvidado, StatusConvite } from '../../core/models/convidado.model';
import { ConvidadoModal } from './convidado.modal';

type Filtro = 'todos' | StatusConvite;
type FiltroGrupo = 'todos' | GrupoConvidado;

const percentual = (parte: number, total: number): number => (total === 0 ? 0 : Math.round((parte / total) * 100));

// Lista de convidados: quem já foi convidado, quem confirmou presença e quem recusou.
@Component({
  selector: 'app-convidados',
  standalone: true,
  imports: [ConvidadoModal],
  templateUrl: './convidados.page.html',
})
export class ConvidadosPage {
  private readonly convidadosService = inject(ConvidadosService);

  protected readonly statusOpcoes = STATUS;
  protected readonly rotuloDoGrupo = rotuloDoGrupo;
  protected readonly classeDoStatus = classeDoStatus;
  protected readonly pessoasDoConvite = pessoasDoConvite;

  protected readonly convidados = signal<Convidado[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly filtro = signal<Filtro>('todos');
  protected readonly filtroGrupo = signal<FiltroGrupo>('todos');
  protected readonly busca = signal('');

  protected readonly modalAberto = signal(false);
  protected readonly emEdicao = signal<Convidado | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erroModal = signal<string | null>(null);

  protected readonly resumo = computed(() => {
    const lista = this.convidados();
    const pessoas = (itens: Convidado[]) => itens.reduce((soma, c) => soma + pessoasDoConvite(c), 0);

    const enviados = lista.filter((c) => c.status !== 'NaoConvidado');
    const confirmados = lista.filter((c) => c.status === 'Confirmado');
    const aguardando = lista.filter((c) => c.status === 'Convidado');
    const recusaram = lista.filter((c) => c.status === 'Recusou');
    const totalPessoas = pessoas(lista);

    return {
      convites: lista.length,
      totalPessoas,
      enviados: enviados.length,
      enviadosPct: percentual(enviados.length, lista.length),
      confirmadosPessoas: pessoas(confirmados),
      confirmadosPct: percentual(pessoas(confirmados), totalPessoas),
      aguardandoPessoas: pessoas(aguardando),
      aguardandoConvites: aguardando.length,
      recusaram: recusaram.length,
    };
  });

  protected readonly filtros = computed<{ valor: Filtro; rotulo: string }[]>(() => {
    const lista = this.convidados();
    const contar = (status: StatusConvite) => lista.filter((c) => c.status === status).length;
    return [
      { valor: 'todos', rotulo: `Todos (${lista.length})` },
      { valor: 'NaoConvidado', rotulo: `Não convidados (${contar('NaoConvidado')})` },
      { valor: 'Convidado', rotulo: `Aguardando (${contar('Convidado')})` },
      { valor: 'Confirmado', rotulo: `Confirmados (${contar('Confirmado')})` },
      { valor: 'Recusou', rotulo: `Recusaram (${contar('Recusou')})` },
    ];
  });

  protected readonly filtrosGrupo = computed<{ valor: FiltroGrupo; rotulo: string }[]>(() => {
    const lista = this.convidados();
    const contar = (grupo: GrupoConvidado) => lista.filter((c) => c.grupo === grupo).length;
    return [
      { valor: 'todos', rotulo: 'Todos os grupos' },
      ...GRUPOS.map((g) => ({ valor: g.valor as FiltroGrupo, rotulo: `${g.rotulo} (${contar(g.valor)})` })),
    ];
  });

  protected readonly visiveis = computed(() => {
    const filtro = this.filtro();
    const grupo = this.filtroGrupo();
    const termo = normalizar(this.busca().trim());

    return this.convidados()
      .filter((c) => (filtro === 'todos' ? true : c.status === filtro))
      .filter((c) => (grupo === 'todos' ? true : c.grupo === grupo))
      .filter((c) => termo === '' || normalizar(c.nome).includes(termo))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  constructor() {
    this.convidadosService
      .listar()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.convidados.set(lista),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  /** Troca a situação do convite direto na lista, sem abrir o formulário. */
  protected mudarStatus(convidado: Convidado, evento: Event): void {
    if (this.processando() !== null) return;
    const status = (evento.target as HTMLSelectElement).value as StatusConvite;
    if (status === convidado.status) return;

    this.processando.set(convidado.id);
    this.erro.set(null);

    this.convidadosService
      .definirStatus(convidado.id, status)
      .pipe(finalize(() => this.processando.set(null)))
      .subscribe({
        next: (atualizado) =>
          this.convidados.update((lista) => lista.map((c) => (c.id === atualizado.id ? atualizado : c))),
        error: (erro: unknown) => {
          this.erro.set(mensagemDeErro(erro));
          // Volta o seletor para a situação que está salva
          this.convidados.update((lista) => [...lista]);
        },
      });
  }

  protected abrirNovo(): void {
    this.emEdicao.set(null);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected abrirEdicao(convidado: Convidado): void {
    this.emEdicao.set(convidado);
    this.erroModal.set(null);
    this.modalAberto.set(true);
  }

  protected fecharModal(): void {
    if (this.salvando()) return;
    this.modalAberto.set(false);
  }

  protected salvar(dados: DadosConvidado): void {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erroModal.set(null);

    const atual = this.emEdicao();
    const chamada = atual
      ? this.convidadosService.atualizar(atual.id, dados)
      : this.convidadosService.criar(dados);

    chamada.pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: (salvo) => {
        this.convidados.update((lista) =>
          atual ? lista.map((c) => (c.id === salvo.id ? salvo : c)) : [...lista, salvo],
        );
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

    this.convidadosService
      .excluir(atual.id)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.convidados.update((lista) => lista.filter((c) => c.id !== atual.id));
          this.modalAberto.set(false);
        },
        error: (erro: unknown) => this.erroModal.set(mensagemDeErro(erro)),
      });
  }
}

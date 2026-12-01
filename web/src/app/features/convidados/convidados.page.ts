import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import {
  GRUPOS,
  STATUS,
  classeDoStatus,
  corDoGrupo,
  normalizar,
  pessoasDoConvite,
  rotuloDaConfirmacao,
  rotuloDoGrupo,
} from '../../core/convidados/convidados.util';
import { ConvidadosService } from '../../core/convidados/convidados.service';
import { Convidado, DadosConvidado, GrupoConvidado, StatusConvite } from '../../core/models/convidado.model';
import { iniciaisDoNome } from '../../core/perfil/perfil.util';
import { ConvidadoModal } from './convidado.modal';

type Filtro = 'todos' | StatusConvite;
type FiltroGrupo = 'todos' | GrupoConvidado;

/** Quantos convidados aparecem por página da tabela. */
const POR_PAGINA = 6;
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
  protected readonly corDoGrupo = corDoGrupo;
  protected readonly classeDoStatus = classeDoStatus;
  protected readonly rotuloDaConfirmacao = rotuloDaConfirmacao;
  protected readonly iniciais = iniciaisDoNome;

  protected readonly convidados = signal<Convidado[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly filtro = signal<Filtro>('todos');
  protected readonly filtroGrupo = signal<FiltroGrupo>('todos');
  protected readonly busca = signal('');
  protected readonly pagina = signal(1);

  protected readonly modalAberto = signal(false);
  protected readonly emEdicao = signal<Convidado | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erroModal = signal<string | null>(null);

  protected readonly resumo = computed(() => {
    const lista = this.convidados();
    const pessoas = (itens: Convidado[]) => itens.reduce((soma, c) => soma + pessoasDoConvite(c), 0);

    const enviados = lista.filter((c) => c.status !== 'NaoConvidado');
    const confirmados = lista.filter((c) => c.status === 'Confirmado');
    const totalPessoas = pessoas(lista);
    const enviadosPct = percentual(enviados.length, lista.length);

    return {
      convites: lista.length,
      totalPessoas,
      enviados: enviados.length,
      enviadosPct,
      faltam: lista.length - enviados.length,
      faltamPct: lista.length === 0 ? 0 : 100 - enviadosPct,
      confirmadosPessoas: pessoas(confirmados),
      confirmadosPct: percentual(pessoas(confirmados), totalPessoas),
    };
  });

  /** Opções do seletor de status (com a quantidade de cada um). */
  protected readonly filtros = computed<{ valor: Filtro; rotulo: string }[]>(() => {
    const lista = this.convidados();
    const contar = (status: StatusConvite) => lista.filter((c) => c.status === status).length;
    return [
      { valor: 'todos', rotulo: 'Todos os status' },
      { valor: 'NaoConvidado', rotulo: `Não convidados (${contar('NaoConvidado')})` },
      { valor: 'Convidado', rotulo: `Aguardando (${contar('Convidado')})` },
      { valor: 'Confirmado', rotulo: `Confirmados (${contar('Confirmado')})` },
      { valor: 'Recusou', rotulo: `Recusaram (${contar('Recusou')})` },
    ];
  });

  /** Itens da coluna "Grupos": o primeiro limpa o filtro, os outros filtram por grupo. */
  protected readonly filtrosGrupo = computed<{ valor: FiltroGrupo; rotulo: string; total: number }[]>(() => {
    const lista = this.convidados();
    return [
      { valor: 'todos', rotulo: 'Todos os grupos', total: lista.length },
      ...GRUPOS.map((g) => ({
        valor: g.valor as FiltroGrupo,
        rotulo: g.rotulo,
        total: lista.filter((c) => c.grupo === g.valor).length,
      })),
    ];
  });

  /** Todos os convidados que passam pelos filtros e pela busca, em ordem alfabética. */
  protected readonly filtrados = computed(() => {
    const filtro = this.filtro();
    const grupo = this.filtroGrupo();
    const termo = normalizar(this.busca().trim());

    return this.convidados()
      .filter((c) => (filtro === 'todos' ? true : c.status === filtro))
      .filter((c) => (grupo === 'todos' ? true : c.grupo === grupo))
      .filter((c) => termo === '' || normalizar(c.nome).includes(termo))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / POR_PAGINA)));

  /** Nunca passa da última página (por exemplo, depois de excluir o último da página). */
  protected readonly paginaAtual = computed(() => Math.min(this.pagina(), this.totalPaginas()));

  /** Só os convidados da página atual. */
  protected readonly visiveis = computed(() => {
    const inicio = (this.paginaAtual() - 1) * POR_PAGINA;
    return this.filtrados().slice(inicio, inicio + POR_PAGINA);
  });

  /** "Mostrando 1–8 de 120 convidados". */
  protected readonly faixa = computed(() => {
    const total = this.filtrados().length;
    if (total === 0) return { inicio: 0, fim: 0, total };
    const inicio = (this.paginaAtual() - 1) * POR_PAGINA + 1;
    return { inicio, fim: Math.min(total, inicio + POR_PAGINA - 1), total };
  });

  /** Números das páginas; null vira reticências. */
  protected readonly paginas = computed<(number | null)[]>(() => {
    const total = this.totalPaginas();
    const atual = this.paginaAtual();
    const numeros = [...new Set([1, total, atual - 1, atual, atual + 1])]
      .filter((n) => n >= 1 && n <= total)
      .sort((a, b) => a - b);

    const resultado: (number | null)[] = [];
    numeros.forEach((n, indice) => {
      if (indice > 0 && n - numeros[indice - 1] > 1) resultado.push(null);
      resultado.push(n);
    });
    return resultado;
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

  protected escolherGrupo(grupo: FiltroGrupo): void {
    this.filtroGrupo.set(grupo);
    this.pagina.set(1);
  }

  protected escolherStatus(evento: Event): void {
    this.filtro.set(this.valor(evento) as Filtro);
    this.pagina.set(1);
  }

  protected buscar(evento: Event): void {
    this.busca.set(this.valor(evento));
    this.pagina.set(1);
  }

  protected irParaPagina(numero: number): void {
    this.pagina.set(Math.min(Math.max(1, numero), this.totalPaginas()));
  }

  /** Troca a situação do convite direto na tabela, sem abrir o formulário. */
  protected mudarStatus(convidado: Convidado, evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    const status = select.value as StatusConvite;
    if (status === convidado.status) return;

    if (this.processando() !== null) {
      select.value = convidado.status;
      return;
    }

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
          select.value = convidado.status; // volta para o que está salvo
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

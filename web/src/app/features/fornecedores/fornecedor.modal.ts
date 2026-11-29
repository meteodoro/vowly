import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnInit,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CategoriasService } from '../../core/categorias/categorias.service';
import { DocumentosFornecedor } from './documentos-fornecedor';
import { emailValido } from '../../core/fornecedores/fornecedores.util';
import { DadosFornecedor, Fornecedor, STATUS_FORNECEDOR, StatusFornecedor } from '../../core/models/fornecedor.model';

const MAXIMO_ITENS = 10;

// Modal para cadastrar, editar e excluir um fornecedor.
@Component({
  selector: 'app-fornecedor-modal',
  standalone: true,
  imports: [DocumentosFornecedor],
  templateUrl: './fornecedor.modal.html',
})
export class FornecedorModal implements OnInit, AfterViewInit {
  /** Quando informado, o modal edita esse fornecedor em vez de criar um novo. */
  @Input() fornecedor: Fornecedor | null = null;
  @Input() salvando = false;
  @Input() erro: string | null = null;
  @Output() cancelar = new EventEmitter<void>();
  @Output() salvar = new EventEmitter<DadosFornecedor>();
  @Output() excluir = new EventEmitter<void>();

  @ViewChild('campoNome') private campoNome?: ElementRef<HTMLInputElement>;

  private readonly categoriasService = inject(CategoriasService);

  /** Categorias do casamento (API) + "Outros". Na edição, mantém a categoria atual mesmo que ela não esteja mais na lista. */
  protected readonly categorias = computed(() => {
    const nomes = this.categoriasService.lista().map((c) => c.nome);
    if (!nomes.includes('Outros')) nomes.push('Outros');
    const atual = this.fornecedor?.categoria;
    if (atual && !nomes.includes(atual)) nomes.unshift(atual);
    return nomes;
  });

  // Escolha feita à mão; enquanto não há, vale a categoria do fornecedor (edição) ou a primeira da lista.
  protected readonly categoriaEscolhida = signal<string | null>(null);
  protected readonly categoria = computed(
    () => this.categoriaEscolhida() ?? this.fornecedor?.categoria ?? this.categorias()[0] ?? 'Outros',
  );
  protected readonly statusOpcoes = STATUS_FORNECEDOR;

  protected readonly nome = signal('');
  protected readonly status = signal<StatusFornecedor>('cotando');
  protected readonly contato = signal('');
  protected readonly telefone = signal('');
  protected readonly email = signal('');
  protected readonly observacoes = signal('');
  protected readonly valorOrcado = signal('');
  protected readonly condicoes = signal('');
  protected readonly pros = signal<string[]>([]);
  protected readonly contras = signal<string[]>([]);
  protected readonly rascunho = { pros: signal(''), contras: signal('') };
  protected readonly erroLocal = signal<string | null>(null);
  protected readonly confirmandoExclusao = signal(false);

  protected get editando(): boolean {
    return this.fornecedor !== null;
  }

  ngOnInit(): void {
    // A tela de fornecedores não carrega as categorias; se ainda não vieram, busca aqui
    if (this.categoriasService.lista().length === 0) this.categoriasService.carregar();

    const f = this.fornecedor;
    if (!f) return;

    this.nome.set(f.nome);
    this.status.set(f.status);
    this.contato.set(f.contato ?? '');
    this.telefone.set(f.telefone ?? '');
    this.email.set(f.email ?? '');
    this.observacoes.set(f.observacoes ?? '');
    this.valorOrcado.set(f.valorOrcado === null ? '' : String(f.valorOrcado));
    this.condicoes.set(f.condicoesPagamento ?? '');
    this.pros.set([...f.pros]);
    this.contras.set([...f.contras]);
  }

  ngAfterViewInit(): void {
    this.campoNome?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.cancelar.emit();
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erroLocal.set(null);

    if (!this.nome().trim()) return this.erroLocal.set('Informe o nome do fornecedor.');
    if (this.email().trim() && !emailValido(this.email().trim())) {
      return this.erroLocal.set('Informe um e-mail válido ou deixe o campo em branco.');
    }

    const valorBruto = this.valorOrcado().trim();
    const valorOrcado = valorBruto === '' ? null : Math.round(Number(valorBruto) * 100) / 100;
    if (valorOrcado !== null && (!Number.isFinite(valorOrcado) || valorOrcado < 0)) {
      return this.erroLocal.set('Informe um valor orçado válido ou deixe o campo em branco.');
    }

    // O que foi digitado e ainda não adicionado à lista também entra.
    this.adicionar('pros');
    this.adicionar('contras');

    this.salvar.emit({
      nome: this.nome().trim(),
      categoria: this.categoria(),
      status: this.status(),
      contato: this.contato().trim() || null,
      telefone: this.telefone().trim() || null,
      email: this.email().trim() || null,
      observacoes: this.observacoes().trim() || null,
      valorOrcado,
      condicoesPagamento: this.condicoes().trim() || null,
      pros: this.pros(),
      contras: this.contras(),
    });
  }

  protected itens(chave: 'pros' | 'contras'): string[] {
    return chave === 'pros' ? this.pros() : this.contras();
  }

  protected adicionar(chave: 'pros' | 'contras', evento?: Event): void {
    evento?.preventDefault(); // Enter no campo não deve enviar o formulário
    const texto = this.rascunho[chave]().trim();
    if (!texto) return;

    const lista = chave === 'pros' ? this.pros : this.contras;
    if (lista().length < MAXIMO_ITENS) lista.update((itens) => [...itens, texto]);
    this.rascunho[chave].set('');
  }

  protected remover(chave: 'pros' | 'contras', indice: number): void {
    const lista = chave === 'pros' ? this.pros : this.contras;
    lista.update((itens) => itens.filter((_, posicao) => posicao !== indice));
  }

  /** A exclusão pede um segundo clique para evitar apagar sem querer. */
  protected pedirExclusao(): void {
    if (!this.confirmandoExclusao()) {
      this.confirmandoExclusao.set(true);
      return;
    }
    this.excluir.emit();
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }
}

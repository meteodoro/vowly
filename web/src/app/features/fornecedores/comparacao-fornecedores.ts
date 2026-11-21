import { Component, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { DocumentosService } from '../../core/fornecedores/documentos.service';
import { formatarTamanho } from '../../core/fornecedores/documentos.util';
import { ComparacaoValores, compararValores } from '../../core/fornecedores/fornecedores.util';
import { DocumentoFornecedor, TIPOS_DOCUMENTO } from '../../core/models/documento-fornecedor.model';
import { Fornecedor, STATUS_FORNECEDOR, StatusFornecedor } from '../../core/models/fornecedor.model';

const CLASSE_STATUS: Record<StatusFornecedor, string> = {
  cotando: 'bg-[#E6C579]/40 text-[#8A6A1E]',
  contratado: 'bg-[#A7B88F]/30 text-[#4F6038]',
  descartado: 'bg-bege/50 text-carvao/70',
};

// Comparação lado a lado de dois fornecedores da mesma categoria.
@Component({
  selector: 'app-comparacao-fornecedores',
  standalone: true,
  templateUrl: './comparacao-fornecedores.html',
})
export class ComparacaoFornecedores implements OnInit, OnDestroy {
  @Input({ required: true }) primeiro!: Fornecedor;
  @Input({ required: true }) segundo!: Fornecedor;
  /** Verdadeiro enquanto a escolha está sendo confirmada (trava os botões e o Esc). */
  @Input() escolhendo = false;
  @Input() erro: string | null = null;
  @Output() fechar = new EventEmitter<void>();
  @Output() escolher = new EventEmitter<Fornecedor>();

  protected colunas: Fornecedor[] = [];
  protected comparacao!: ComparacaoValores;

  protected readonly documentos = signal<Record<number, DocumentoFornecedor[]>>({});
  protected readonly erroDocumentos = signal<string | null>(null);

  private readonly inscricoes = new Subscription();

  constructor(private readonly documentosService: DocumentosService) {}

  ngOnInit(): void {
    this.colunas = [this.primeiro, this.segundo];
    this.comparacao = compararValores(this.primeiro.valorOrcado, this.segundo.valorOrcado);

    this.inscricoes.add(
      forkJoin([
        this.documentosService.listar(this.primeiro.id),
        this.documentosService.listar(this.segundo.id),
      ]).subscribe({
        next: ([a, b]) => this.documentos.set({ [this.primeiro.id]: a, [this.segundo.id]: b }),
        error: (erro: unknown) => this.erroDocumentos.set(mensagemDeErro(erro)),
      }),
    );
  }

  ngOnDestroy(): void {
    this.inscricoes.unsubscribe();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (!this.escolhendo) this.fechar.emit();
  }

  protected baixar(documento: DocumentoFornecedor): void {
    this.inscricoes.add(
      this.documentosService.baixar(documento.id).subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = documento.nome;
          link.click();
          URL.revokeObjectURL(url);
        },
        error: (erro: unknown) => this.erroDocumentos.set(mensagemDeErro(erro)),
      }),
    );
  }

  protected documentosDe(fornecedor: Fornecedor): DocumentoFornecedor[] {
    return this.documentos()[fornecedor.id] ?? [];
  }

  protected rotuloStatus(status: StatusFornecedor): string {
    return STATUS_FORNECEDOR.find((s) => s.valor === status)?.rotulo ?? status;
  }

  protected classeStatus(status: StatusFornecedor): string {
    return CLASSE_STATUS[status];
  }

  protected rotuloTipo(tipo: DocumentoFornecedor['tipo']): string {
    return TIPOS_DOCUMENTO.find((t) => t.valor === tipo)?.rotulo ?? tipo;
  }

  protected tamanho(bytes: number): string {
    return formatarTamanho(bytes);
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }
}

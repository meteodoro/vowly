import { Component, Input, OnDestroy, OnInit, signal } from '@angular/core';
import { Subscription, concatMap, finalize, from } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { DocumentosService } from '../../core/fornecedores/documentos.service';
import { ehPdf, formatarTamanho, validarArquivo } from '../../core/fornecedores/documentos.util';
import { DocumentoFornecedor, TIPOS_DOCUMENTO, TipoDocumento } from '../../core/models/documento-fornecedor.model';

// Lista e envio de documentos (contratos, orçamentos) de um fornecedor.
@Component({
  selector: 'app-documentos-fornecedor',
  standalone: true,
  templateUrl: './documentos-fornecedor.html',
})
export class DocumentosFornecedor implements OnInit, OnDestroy {
  @Input({ required: true }) fornecedorId!: number;

  protected readonly tipos = TIPOS_DOCUMENTO;
  protected readonly documentos = signal<DocumentoFornecedor[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly tipoNovo = signal<TipoDocumento>('contrato');
  protected readonly arrastando = signal(false);
  /** Arquivo sendo enviado agora (null quando não há envio). */
  protected readonly enviando = signal<{ nome: string; percentual: number } | null>(null);
  protected readonly confirmandoExclusao = signal<number | null>(null);

  private readonly inscricoes = new Subscription();

  constructor(private readonly servico: DocumentosService) {}

  ngOnInit(): void {
    this.inscricoes.add(
      this.servico
        .listar(this.fornecedorId)
        .pipe(finalize(() => this.carregando.set(false)))
        .subscribe({
          next: (lista) => this.documentos.set(lista),
          error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
        }),
    );
  }

  ngOnDestroy(): void {
    this.inscricoes.unsubscribe();
  }

  protected aoEscolher(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    this.enviarArquivos(Array.from(entrada.files ?? []));
    entrada.value = ''; // permite escolher o mesmo arquivo de novo
  }

  protected aoSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(false);
    this.enviarArquivos(Array.from(evento.dataTransfer?.files ?? []));
  }

  protected aoArrastar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastando.set(true);
  }

  private enviarArquivos(arquivos: File[]): void {
    if (this.enviando() || arquivos.length === 0) return;
    this.erro.set(null);

    const problemas = arquivos.map(validarArquivo).filter((mensagem): mensagem is string => mensagem !== null);
    const validos = arquivos.filter((arquivo) => validarArquivo(arquivo) === null);
    if (problemas.length) this.erro.set(problemas.join(' '));
    if (validos.length === 0) return;

    // Envia um de cada vez, na ordem escolhida.
    this.inscricoes.add(
      from(validos)
        .pipe(
          concatMap((arquivo) => {
            this.enviando.set({ nome: arquivo.name, percentual: 0 });
            return this.servico.enviar(this.fornecedorId, arquivo, this.tipoNovo());
          }),
          finalize(() => this.enviando.set(null)),
        )
        .subscribe({
          next: (evento) => {
            if (evento.tipo === 'progresso') {
              this.enviando.update((atual) => (atual ? { ...atual, percentual: evento.percentual } : atual));
            } else {
              this.documentos.update((lista) => [evento.documento, ...lista]);
            }
          },
          error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
        }),
    );
  }

  protected baixar(documento: DocumentoFornecedor): void {
    this.erro.set(null);
    this.inscricoes.add(
      this.servico.baixar(documento.id).subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = documento.nome;
          link.click();
          URL.revokeObjectURL(url);
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      }),
    );
  }

  /** A exclusão pede um segundo clique para evitar apagar sem querer. */
  protected excluir(documento: DocumentoFornecedor): void {
    if (this.confirmandoExclusao() !== documento.id) {
      this.confirmandoExclusao.set(documento.id);
      return;
    }

    this.confirmandoExclusao.set(null);
    this.erro.set(null);
    this.inscricoes.add(
      this.servico.excluir(documento.id).subscribe({
        next: () => this.documentos.update((lista) => lista.filter((d) => d.id !== documento.id)),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      }),
    );
  }

  protected rotuloTipo(tipo: TipoDocumento): string {
    return this.tipos.find((t) => t.valor === tipo)?.rotulo ?? tipo;
  }

  protected tamanho(bytes: number): string {
    return formatarTamanho(bytes);
  }

  protected data(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR');
  }

  protected pdf(nome: string): boolean {
    return ehPdf(nome);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLSelectElement).value;
  }
}

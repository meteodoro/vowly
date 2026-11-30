import { Component, ElementRef, HostListener, OnInit, input, output, signal, viewChild } from '@angular/core';
import { Convidado, DadosConvidado, GrupoConvidado, StatusConvite } from '../../core/models/convidado.model';
import { GRUPOS, STATUS } from '../../core/convidados/convidados.util';

const MAXIMO_ACOMPANHANTES = 10;

// Janela para cadastrar ou editar um convidado.
@Component({
  selector: 'app-convidado-modal',
  standalone: true,
  templateUrl: './convidado.modal.html',
})
export class ConvidadoModal implements OnInit {
  readonly convidado = input<Convidado | null>(null);
  readonly salvando = input(false);
  readonly erro = input<string | null>(null);

  readonly cancelar = output<void>();
  readonly salvar = output<DadosConvidado>();
  readonly excluir = output<void>();

  protected readonly grupos = GRUPOS;
  protected readonly statusOpcoes = STATUS;

  protected readonly nome = signal('');
  protected readonly grupo = signal<GrupoConvidado>('Familia');
  protected readonly acompanhantes = signal(0);
  protected readonly status = signal<StatusConvite>('NaoConvidado');
  protected readonly problema = signal<string | null>(null);
  protected readonly confirmandoExclusao = signal(false);

  private readonly painel = viewChild<ElementRef<HTMLElement>>('painel');
  private readonly campoNome = viewChild<ElementRef<HTMLInputElement>>('campoNome');

  ngOnInit(): void {
    const atual = this.convidado();
    if (atual) {
      this.nome.set(atual.nome);
      this.grupo.set(atual.grupo);
      this.acompanhantes.set(atual.acompanhantes);
      this.status.set(atual.status);
    }
    setTimeout(() => this.campoNome()?.nativeElement.focus());
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.problema.set(null);

    if (!this.nome().trim()) {
      this.problema.set('Informe o nome do convidado.');
      return;
    }
    const acompanhantes = this.acompanhantes();
    if (!Number.isInteger(acompanhantes) || acompanhantes < 0 || acompanhantes > MAXIMO_ACOMPANHANTES) {
      this.problema.set(`O número de acompanhantes deve ser de 0 a ${MAXIMO_ACOMPANHANTES}.`);
      return;
    }

    this.salvar.emit({
      nome: this.nome().trim(),
      grupo: this.grupo(),
      acompanhantes,
      status: this.status(),
    });
  }

  protected mudarAcompanhantes(texto: string): void {
    const numero = Number(texto);
    this.acompanhantes.set(Number.isNaN(numero) ? 0 : numero);
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.cancelar.emit();
  }

  /** Mantém o Tab dentro da janela enquanto ela está aberta. */
  protected prenderFoco(evento: KeyboardEvent): void {
    const elemento = this.painel()?.nativeElement;
    if (evento.key !== 'Tab' || !elemento) return;

    const itens = Array.from(
      elemento.querySelectorAll<HTMLElement>('input:not([disabled]), select:not([disabled]), button:not([disabled])'),
    );
    if (itens.length === 0) return;

    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];

    if (evento.shiftKey && document.activeElement === primeiro) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primeiro.focus();
    }
  }
}

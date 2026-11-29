import { Component, ElementRef, HostListener, afterNextRender, computed, input, output, signal, viewChild } from '@angular/core';

// QR code de DEMONSTRAÇÃO: o desenho é gerado a partir de uma semente fixa e não representa nenhum
// pagamento (não é lido por aplicativos de banco). Tem os três quadrados de canto para parecer um QR.
const LADO = 29;
const MARGEM = 4;

function criarQrFalso(): string {
  const cantos = [
    [0, 0],
    [LADO - 7, 0],
    [0, LADO - 7],
  ];

  const reservado = (x: number, y: number) =>
    cantos.some(([cx, cy]) => x >= cx - 1 && x <= cx + 7 && y >= cy - 1 && y <= cy + 7);

  const localizador = (x: number, y: number) =>
    cantos.some(([cx, cy]) => {
      const dx = x - cx;
      const dy = y - cy;
      if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return false;
      return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
    });

  let semente = 20261203;
  const proximo = () => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente >>> 24;
  };

  let caminho = '';
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const escuro = reservado(x, y) ? localizador(x, y) : proximo() < 118;
      if (escuro) caminho += `M${x + MARGEM} ${y + MARGEM}h1v1h-1z`;
    }
  }
  return caminho;
}

const QR_FALSO = criarQrFalso();

// Janela de pagamento por Pix (simulada): nenhum pagamento é processado nem dado financeiro é coletado.
@Component({
  selector: 'app-pix-modal',
  standalone: true,
  templateUrl: './pix.modal.html',
})
export class PixModal {
  readonly valor = input.required<number>();
  readonly processando = input(false);

  readonly cancelar = output<void>();
  readonly confirmar = output<void>();

  protected readonly qr = QR_FALSO;
  protected readonly tamanho = LADO + MARGEM * 2;
  protected readonly copiado = signal(false);

  protected readonly codigo = computed(() => `VOWLY-DEMO-PIX-PREMIUM-${this.valor().toFixed(2)}-NAO-PAGAVEL`);

  private readonly painel = viewChild<ElementRef<HTMLElement>>('painel');
  private readonly botaoConfirmar = viewChild<ElementRef<HTMLButtonElement>>('botaoConfirmar');

  constructor() {
    afterNextRender(() => this.botaoConfirmar()?.nativeElement.focus());
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  protected async copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.codigo());
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      // Sem permissão para a área de transferência: a pessoa pode selecionar o texto na tela
    }
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.cancelar.emit();
  }

  /** Mantém o Tab dentro da janela enquanto ela está aberta. */
  protected prenderFoco(evento: KeyboardEvent): void {
    const elemento = this.painel()?.nativeElement;
    if (evento.key !== 'Tab' || !elemento) return;

    const itens = Array.from(elemento.querySelectorAll<HTMLElement>('button:not([disabled])'));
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

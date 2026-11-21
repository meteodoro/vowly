import { Component, ElementRef, HostListener, OnDestroy, ViewChild, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AvisosCampainha } from './avisos/avisos-campainha';
import { Sidebar } from './sidebar/sidebar';

/** Largura a partir da qual o menu lateral fixo aparece (breakpoint "lg" do Tailwind). */
const LARGURA_MENU_FIXO = 1024;

// Estrutura das telas logadas: menu lateral fixo no computador e menu em gaveta no celular e no tablet.
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, Sidebar, AvisosCampainha],
  templateUrl: './shell.layout.html',
})
export class ShellLayout implements OnDestroy {
  private readonly router = inject(Router);
  private readonly inscricao: Subscription;

  protected readonly menuAberto = signal(false);

  @ViewChild('botaoMenu') private botaoMenu?: ElementRef<HTMLButtonElement>;
  @ViewChild('botaoFechar') private botaoFechar?: ElementRef<HTMLButtonElement>;
  @ViewChild('painelMenu') private painelMenu?: ElementRef<HTMLElement>;

  constructor() {
    // Ao trocar de página o menu fecha sozinho.
    this.inscricao = this.router.events
      .pipe(filter((evento) => evento instanceof NavigationEnd))
      .subscribe(() => this.fecharMenu(false));

    // Com o menu aberto, a página de trás não rola.
    effect(() => {
      document.body.style.overflow = this.menuAberto() ? 'hidden' : '';
    });
  }

  ngOnDestroy(): void {
    this.inscricao.unsubscribe();
    document.body.style.overflow = '';
  }

  protected abrirMenu(): void {
    this.menuAberto.set(true);
    // Depois que a gaveta aparece, o foco vai para o botão de fechar (leitores de tela e teclado).
    setTimeout(() => this.botaoFechar?.nativeElement.focus());
  }

  /** Fecha a gaveta. Quando foi a pessoa que fechou, o foco volta para o botão que abriu o menu. */
  protected fecharMenu(devolverFoco = true): void {
    if (!this.menuAberto()) return;
    this.menuAberto.set(false);
    if (devolverFoco) setTimeout(() => this.botaoMenu?.nativeElement.focus());
  }

  /** Clicar em qualquer link do menu fecha a gaveta, mesmo que seja a página em que a pessoa já está. */
  protected aoClicarNoPainel(evento: Event): void {
    if ((evento.target as HTMLElement).closest('a')) this.fecharMenu(false);
  }

  /** Mantém o Tab dentro da gaveta enquanto ela está aberta. */
  protected prenderFoco(evento: KeyboardEvent): void {
    if (evento.key !== 'Tab' || !this.painelMenu) return;

    const itens = Array.from(
      this.painelMenu.nativeElement.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
    );
    if (itens.length === 0) return;

    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];
    const ativo = document.activeElement;

    if (evento.shiftKey && ativo === primeiro) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && ativo === ultimo) {
      evento.preventDefault();
      primeiro.focus();
    }
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.fecharMenu();
  }

  /** Se a tela ficar larga (ex.: girar o tablet), o menu fixo assume e a gaveta fecha. */
  @HostListener('window:resize')
  protected aoRedimensionar(): void {
    if (window.innerWidth >= LARGURA_MENU_FIXO) this.fecharMenu(false);
  }
}

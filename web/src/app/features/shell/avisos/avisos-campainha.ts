import { Component, ElementRef, HostListener, Input, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AvisosService } from '../../../core/avisos/avisos.service';

// Sininho de avisos. `compacto` = versão da barra superior do celular.
@Component({
  selector: 'app-avisos-campainha',
  standalone: true,
  templateUrl: './avisos-campainha.html',
})
export class AvisosCampainha {
  private readonly servico = inject(AvisosService);
  private readonly router = inject(Router);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input() compacto = false;

  protected readonly avisos = this.servico.avisos;
  protected readonly quantidade = computed(() => this.avisos().length);
  protected readonly aberto = signal(false);

  protected alternar(): void {
    if (!this.aberto()) this.servico.recarregar();
    this.aberto.update((v) => !v);
  }

  protected irPara(rota: string): void {
    this.aberto.set(false);
    this.router.navigateByUrl(rota);
  }

  @HostListener('document:click', ['$event'])
  protected aoClicarFora(evento: MouseEvent): void {
    if (this.aberto() && !this.elemento.nativeElement.contains(evento.target as Node)) {
      this.aberto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected fechar(): void {
    this.aberto.set(false);
  }
}

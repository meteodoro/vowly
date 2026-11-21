import { Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AssinaturaService } from '../../core/assinatura/assinatura.service';
import { PLANOS } from '../../core/assinatura/planos';
import { Assinatura, Plano } from '../../core/models/assinatura.model';

// Escolha do plano e situação da assinatura.
@Component({
  selector: 'app-assinatura',
  standalone: true,
  templateUrl: './assinatura.page.html',
})
export class AssinaturaPage {
  private readonly assinaturaService = inject(AssinaturaService);

  protected readonly planos = PLANOS;
  protected readonly assinatura = signal<Assinatura | null>(null);
  protected readonly carregando = signal(true);
  protected readonly processando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);

  /** Uso do limite de despesas; null quando o plano é ilimitado. */
  protected readonly uso = computed(() => {
    const assinatura = this.assinatura();
    if (!assinatura || assinatura.limiteDespesas === null) return null;

    const { despesasUsadas: usadas, limiteDespesas: limite } = assinatura;
    return { usadas, limite, percentual: Math.min(100, Math.round((usadas / limite) * 100)) };
  });

  constructor() {
    this.assinaturaService
      .obter()
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (assinatura) => this.assinatura.set(assinatura),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected ehAtual(plano: Plano): boolean {
    return this.assinatura()?.plano === plano.id;
  }

  protected fazerUpgrade(): void {
    if (this.processando()) return;
    this.processando.set(true);
    this.erro.set(null);
    this.sucesso.set(null);

    this.assinaturaService
      .fazerUpgrade()
      .pipe(finalize(() => this.processando.set(false)))
      .subscribe({
        next: (assinatura) => {
          this.assinatura.set(assinatura);
          this.sucesso.set('Plano Premium ativado! Agora você pode cadastrar despesas sem limite.');
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }
}

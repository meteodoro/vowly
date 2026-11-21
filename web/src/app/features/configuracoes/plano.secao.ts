import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AssinaturaService } from '../../core/assinatura/assinatura.service';
import { PLANOS } from '../../core/assinatura/planos';
import { Assinatura } from '../../core/models/assinatura.model';

// Aba "Plano": o plano atual, o uso do limite e o caminho para a tela de planos.
@Component({
  selector: 'app-plano-secao',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './plano.secao.html',
})
export class PlanoSecao {
  private readonly assinaturaService = inject(AssinaturaService);

  protected readonly assinatura = signal<Assinatura | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);

  protected readonly plano = computed(() => PLANOS.find((p) => p.id === this.assinatura()?.plano) ?? null);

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
}

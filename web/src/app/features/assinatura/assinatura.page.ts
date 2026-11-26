import { Component, computed, inject, signal } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AssinaturaService } from '../../core/assinatura/assinatura.service';
import { planosDisponiveis } from '../../core/assinatura/planos';
import { formatarData } from '../../core/despesas/parcelas.util';
import { Assinatura, Plano } from '../../core/models/assinatura.model';

// Escolha do plano e situação da assinatura.
@Component({
  selector: 'app-assinatura',
  standalone: true,
  templateUrl: './assinatura.page.html',
})
export class AssinaturaPage {
  private readonly assinaturaService = inject(AssinaturaService);

  protected readonly assinatura = signal<Assinatura | null>(null);
  protected readonly planos = computed(() => planosDisponiveis(this.assinatura()));
  protected readonly carregando = signal(true);
  protected readonly processando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly confirmandoCancelamento = signal(false);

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

  protected data(iso: string | null): string {
    return iso ? formatarData(iso) : '';
  }

  protected fazerUpgrade(): void {
    this.executar(
      this.assinaturaService.fazerUpgrade(),
      'Plano Premium ativado! Agora você pode cadastrar despesas sem limite.',
    );
  }

  /** Reativa uma assinatura cancelada que ainda está no período pago (a API não cobra de novo). */
  protected reativar(): void {
    this.executar(this.assinaturaService.fazerUpgrade(), 'Assinatura reativada. O Premium segue ativo.');
  }

  protected pedirCancelamento(): void {
    this.confirmandoCancelamento.set(true);
  }

  protected desistirDoCancelamento(): void {
    this.confirmandoCancelamento.set(false);
  }

  protected cancelar(): void {
    this.executar(
      this.assinaturaService.cancelar(),
      'Assinatura cancelada. O Premium continua valendo até o fim do período já pago.',
    );
  }

  private executar(chamada: Observable<Assinatura>, mensagem: string): void {
    if (this.processando()) return;
    this.processando.set(true);
    this.erro.set(null);
    this.sucesso.set(null);

    chamada.pipe(finalize(() => this.processando.set(false))).subscribe({
      next: (assinatura) => {
        this.assinatura.set(assinatura);
        this.confirmandoCancelamento.set(false);
        this.sucesso.set(mensagem);
      },
      error: (erro: unknown) => {
        this.confirmandoCancelamento.set(false);
        this.erro.set(mensagemDeErro(erro));
      },
    });
  }
}

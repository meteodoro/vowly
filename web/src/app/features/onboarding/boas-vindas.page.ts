import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { CasamentoService } from '../../core/casamento/casamento.service';

// Onboarding em passos: cadastra o casamento antes de liberar o resto do sistema.
@Component({
  selector: 'app-boas-vindas',
  templateUrl: './boas-vindas.page.html',
})
export class BoasVindasPage {
  private readonly casamentos = inject(CasamentoService);
  private readonly router = inject(Router);

  protected readonly totalPassos = 4;
  protected readonly passos = [1, 2, 3, 4];

  protected readonly passo = signal(1);
  protected readonly nomeNoivo1 = signal('');
  protected readonly nomeNoivo2 = signal('');
  protected readonly dataPrevista = signal('');
  protected readonly localNome = signal('');
  protected readonly cidade = signal('');
  protected readonly orcamento = signal('');
  protected readonly erro = signal<string | null>(null);
  protected readonly carregando = signal(false);

  protected avancar(evento: Event): void {
    evento.preventDefault();
    this.erro.set(null);

    const problema = this.validarPasso();
    if (problema) {
      this.erro.set(problema);
      return;
    }

    if (this.passo() < this.totalPassos) {
      this.passo.update((p) => p + 1);
      return;
    }

    this.salvar();
  }

  protected voltar(): void {
    this.erro.set(null);
    this.passo.update((p) => Math.max(1, p - 1));
  }

  protected pularLocal(): void {
    this.erro.set(null);
    this.localNome.set('');
    this.cidade.set('');
    this.passo.set(4);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  private salvar(): void {
    this.carregando.set(true);

    this.casamentos
      .criar({
        nomeNoivo1: this.nomeNoivo1().trim(),
        nomeNoivo2: this.nomeNoivo2().trim(),
        dataPrevista: this.dataPrevista(),
        localNome: this.localNome().trim() || null,
        cidade: this.cidade().trim() || null,
        orcamentoTotal: Number(this.orcamento()),
      })
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/resumo'),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  private validarPasso(): string | null {
    switch (this.passo()) {
      case 1:
        return !this.nomeNoivo1().trim() || !this.nomeNoivo2().trim()
          ? 'Informe o nome dos dois noivos.'
          : null;
      case 2:
        return this.dataPrevista() ? null : 'Informe a data prevista do casamento.';
      case 3:
        return null; // local e cidade são opcionais
      default: {
        const valor = Number(this.orcamento());
        if (!(valor > 0)) return 'O orçamento deve ser maior que zero.';
        if (valor > 999999999.99) return 'O orçamento informado é maior que o limite permitido.';
        return null;
      }
    }
  }
}

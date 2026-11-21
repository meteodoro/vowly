import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AuthService } from '../../core/auth/auth.service';
import { PerfilService } from '../../core/perfil/perfil.service';

const PALAVRA_DE_CONFIRMACAO = 'EXCLUIR';

// Aba "Conta": sair e excluir a conta.
@Component({
  selector: 'app-conta-secao',
  standalone: true,
  templateUrl: './conta.secao.html',
})
export class ContaSecao {
  protected readonly auth = inject(AuthService);
  private readonly perfilService = inject(PerfilService);

  protected readonly palavra = PALAVRA_DE_CONFIRMACAO;
  protected readonly confirmando = signal(false);
  protected readonly digitado = signal('');
  protected readonly excluindo = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected confirmacaoCorreta(): boolean {
    return this.digitado().trim().toUpperCase() === PALAVRA_DE_CONFIRMACAO;
  }

  protected cancelar(): void {
    this.confirmando.set(false);
    this.digitado.set('');
    this.erro.set(null);
  }

  protected excluir(): void {
    if (!this.confirmacaoCorreta() || this.excluindo()) return;
    this.excluindo.set(true);
    this.erro.set(null);

    this.perfilService
      .excluirConta()
      .pipe(finalize(() => this.excluindo.set(false)))
      .subscribe({
        next: () => this.auth.sair(),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

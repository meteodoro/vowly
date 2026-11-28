import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AuthService } from '../../core/auth/auth.service';
import { PerfilService } from '../../core/perfil/perfil.service';

// Aba "Conta": sair e excluir a conta (a API pede a senha para confirmar).
@Component({
  selector: 'app-conta-secao',
  standalone: true,
  templateUrl: './conta.secao.html',
})
export class ContaSecao {
  protected readonly auth = inject(AuthService);
  private readonly perfilService = inject(PerfilService);

  protected readonly confirmando = signal(false);
  protected readonly senha = signal('');
  protected readonly excluindo = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected podeExcluir(): boolean {
    return this.senha().length > 0;
  }

  protected cancelar(): void {
    this.confirmando.set(false);
    this.senha.set('');
    this.erro.set(null);
  }

  protected excluir(): void {
    if (!this.podeExcluir() || this.excluindo()) return;
    this.excluindo.set(true);
    this.erro.set(null);

    this.perfilService
      .excluirConta(this.senha())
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

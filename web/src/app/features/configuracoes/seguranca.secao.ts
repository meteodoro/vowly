import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { PerfilService } from '../../core/perfil/perfil.service';
import { SENHA_MINIMA, validarNovaSenha } from '../../core/perfil/perfil.util';

// Aba "Segurança": troca de senha.
@Component({
  selector: 'app-seguranca-secao',
  standalone: true,
  templateUrl: './seguranca.secao.html',
})
export class SegurancaSecao {
  private readonly perfilService = inject(PerfilService);

  protected readonly senhaMinima = SENHA_MINIMA;
  protected readonly atual = signal('');
  protected readonly nova = signal('');
  protected readonly confirmacao = signal('');
  protected readonly mostrar = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);

  protected salvar(evento: Event): void {
    evento.preventDefault();
    this.sucesso.set(null);

    const problema = validarNovaSenha(this.atual(), this.nova(), this.confirmacao());
    if (problema) return this.erro.set(problema);
    if (this.salvando()) return;

    this.erro.set(null);
    this.salvando.set(true);

    this.perfilService
      .alterarSenha(this.atual(), this.nova())
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => {
          this.atual.set('');
          this.nova.set('');
          this.confirmacao.set('');
          this.sucesso.set('Senha alterada com sucesso.');
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

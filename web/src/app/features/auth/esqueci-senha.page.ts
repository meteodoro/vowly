import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { RecuperacaoSenhaService } from '../../core/auth/recuperacao-senha.service';

// Pede o e-mail e dispara o envio do link de redefinição.
@Component({
  selector: 'app-esqueci-senha',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './esqueci-senha.page.html',
})
export class EsqueciSenhaPage {
  private readonly servico = inject(RecuperacaoSenhaService);

  protected readonly email = signal('');
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected enviar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) return;
    this.erro.set(null);

    const email = this.email().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.erro.set('Informe um e-mail válido.');
      return;
    }

    this.enviando.set(true);
    this.servico
      .solicitar(email)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.enviado.set(true),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected tentarOutroEmail(): void {
    this.enviado.set(false);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

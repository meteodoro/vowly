import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { RecuperacaoSenhaService } from '../../core/auth/recuperacao-senha.service';
import {emailValido} from '../../core/fornecedores/fornecedores.util';

// Destino do link enviado por e-mail: /redefinir-senha?token=...
@Component({
  selector: 'app-redefinir-senha',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './redefinir-senha.page.html',
})
export class RedefinirSenhaPage {
  private readonly servico = inject(RecuperacaoSenhaService);
  private readonly parametros = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  private readonly email = this.parametros.get('email');
  protected readonly senha = signal('');
  protected readonly confirmacao = signal('');
  protected readonly mostrarSenha = signal(false);
  protected readonly enviando = signal(false);
  protected readonly concluido = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected alternarSenha(): void {
    this.mostrarSenha.update((visivel) => !visivel);
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando() || !this.token) return;
    this.erro.set(null);

    if (this.senha().length < 8) return this.erro.set('A senha deve ter pelo menos 8 caracteres.');
    if (this.senha() !== this.confirmacao()) return this.erro.set('As senhas não são iguais.');

    this.enviando.set(true);
    this.servico
      .redefinir(this.email, this.token, this.senha())
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.concluido.set(true),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected readonly emailValido = emailValido;
}

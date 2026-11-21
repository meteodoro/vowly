import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { PerfilService } from '../../core/perfil/perfil.service';
import { NOME_MAXIMO, iniciaisDoNome, validarNome } from '../../core/perfil/perfil.util';

// Aba "Perfil": nome da pessoa que usa o app.
@Component({
  selector: 'app-perfil-secao',
  standalone: true,
  templateUrl: './perfil.secao.html',
})
export class PerfilSecao {
  private readonly perfilService = inject(PerfilService);

  protected readonly nomeMaximo = NOME_MAXIMO;
  protected readonly nomeAtual = this.perfilService.nome;
  protected readonly nome = signal(this.perfilService.nome());
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);

  protected iniciais(): string {
    return iniciaisDoNome(this.nomeAtual());
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    this.sucesso.set(null);

    const problema = validarNome(this.nome());
    if (problema) return this.erro.set(problema);
    if (this.salvando()) return;

    this.erro.set(null);
    this.salvando.set(true);

    this.perfilService
      .salvarNome(this.nome())
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: (nome) => {
          this.nome.set(nome);
          this.sucesso.set('Nome atualizado.');
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

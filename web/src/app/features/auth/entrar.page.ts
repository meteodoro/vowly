import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { AuthService } from '../../core/auth/auth.service';

type Modo = 'entrar' | 'cadastrar';

// Tela completa de entrada: layout dividido (marca + formulário) com abas Entrar / Cadastrar.
@Component({
  selector: 'app-entrar',
  templateUrl: './entrar.page.html',
  standalone: true,
  imports: [RouterLink],
})
export class EntrarPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  protected readonly modo = signal<Modo>(this.modoInicial());
  protected readonly nome = signal('');
  protected readonly email = signal('');
  protected readonly senha = signal('');
  protected readonly lembrar = signal(false);
  protected readonly mostrarSenha = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly carregando = signal(false);

  protected trocarModo(modo: Modo): void {
    this.modo.set(modo);
    this.erro.set(null);
  }

  protected alternarSenha(): void {
    this.mostrarSenha.update((visivel) => !visivel);
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erro.set(null);

    const problema = this.validar();
    if (problema) {
      this.erro.set(problema);
      return;
    }

    this.carregando.set(true);

    const requisicao$ =
      this.modo() === 'cadastrar'
        ? this.auth.registrar({
          nome: this.nome().trim(),
          email: this.email().trim(),
          senha: this.senha(),
        })
        : this.auth.login({ email: this.email().trim(), senha: this.senha() }, this.lembrar());

    requisicao$.pipe(finalize(() => this.carregando.set(false))).subscribe({
      next: () => void this.router.navigateByUrl(this.destinoAposEntrar()),
      error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
    });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  protected marcado(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }

  private modoInicial(): Modo {
    return this.rota.snapshot.queryParamMap.get('aba') === 'cadastrar' ? 'cadastrar' : 'entrar';
  }

  /**
   * Volta para a página que a pessoa tentava abrir (?retorno=/despesas), se houver.
   * Só aceita caminhos internos: nada de "//site.com" ou "https://...".
   */
  private destinoAposEntrar(): string {
    const retorno = this.rota.snapshot.queryParamMap.get('retorno');
    const seguro = retorno && retorno.startsWith('/') && !retorno.startsWith('//') && !retorno.startsWith('/entrar');
    return seguro ? retorno : this.auth.paginaInicial();
  }

  private validar(): string | null {
    const cadastro = this.modo() === 'cadastrar';

    if (cadastro && !this.nome().trim()) return 'Informe seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim())) return 'Informe um e-mail válido.';
    if (!this.senha()) return 'Informe sua senha.';
    if (cadastro && this.senha().length < 8) return 'A senha deve ter pelo menos 8 caracteres.';
    return null;
  }
}

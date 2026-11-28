import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API } from '../api/api.config';
import { AuthResposta, LoginRequest, Perfil, RegistrarRequest } from '../models/api.model';

const CHAVE_SESSAO = 'vowly.sessao';

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _sessao = signal<AuthResposta | null>(this.lerSessao());

  readonly sessao = this._sessao.asReadonly();

  login(dados: LoginRequest, lembrar = false) {
    return this.http
      .post<AuthResposta>(`${API}/auth/login`, dados)
      .pipe(tap((resposta) => this.guardar(resposta, lembrar)));
  }

  registrar(dados: RegistrarRequest, lembrar = true) {
    return this.http
      .post<AuthResposta>(`${API}/auth/registrar`, dados)
      .pipe(tap((resposta) => this.guardar(resposta, lembrar)));
  }

  sair(irParaLogin = true, retorno?: string): void {
    this.limpar();
    if (irParaLogin) {
      // `retorno` só é usado quando a sessão caiu sozinha (401), para voltar à página depois do login
      const voltar = retorno && !retorno.startsWith('/entrar') ? retorno : undefined;
      void this.router.navigate(['/entrar'], { queryParams: voltar ? { retorno: voltar } : undefined });
    }
  }

  token(): string | null {
    const sessao = this._sessao();
    if (!sessao) {
      return null;
    }

    if (new Date(sessao.expiraEm).getTime() <= Date.now()) {
      this.limpar();
      return null;
    }

    return sessao.token;
  }

  estaAutenticado(): boolean {
    return this.token() !== null;
  }

  perfil(): Perfil | null {
    return this.estaAutenticado() ? this._sessao()!.perfil : null;
  }

  paginaInicial(): string {
    return this.perfil() === 'Admin' ? '/admin' : '/resumo';
  }

  /** Atualiza o nome da sessão (depois de editar o perfil) sem pedir novo login. */
  atualizarNome(nome: string): void {
    const atual = this._sessao();
    if (!atual) return;

    const nova: AuthResposta = { ...atual, nome };
    this._sessao.set(nova);
    try {
      // regrava no mesmo armazenamento em que a sessão já estava (lembrar-me ou só esta aba)
      const armazenamento = localStorage.getItem(CHAVE_SESSAO) !== null ? localStorage : sessionStorage;
      armazenamento.setItem(CHAVE_SESSAO, JSON.stringify(nova));
    } catch {
      // sem armazenamento: o nome novo vale só até recarregar a página
    }
  }

  private guardar(sessao: AuthResposta, lembrar: boolean): void {
    this._sessao.set(sessao);
    this.removerSessaoSalva(); // evita ficar uma cópia antiga no outro storage
    try {
      const armazenamento = lembrar ? localStorage : sessionStorage;
      armazenamento.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    } catch {
      // Sem armazenamento disponível: a sessão vale só até recarregar a página
    }
  }

  private limpar(): void {
    this._sessao.set(null);
    this.removerSessaoSalva();
  }

  private removerSessaoSalva(): void {
    try {
      localStorage.removeItem(CHAVE_SESSAO);
      sessionStorage.removeItem(CHAVE_SESSAO);
    } catch {
      // Ignora
    }
  }

  private lerSessao(): AuthResposta | null {
    try {
      const texto =
        localStorage.getItem(CHAVE_SESSAO) ?? sessionStorage.getItem(CHAVE_SESSAO);
      return texto ? (JSON.parse(texto) as AuthResposta) : null;
    } catch {
      return null;
    }
  }
}

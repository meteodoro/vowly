import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { AuthService } from '../auth/auth.service';

// Mock do perfil da pessoa logada. O nome editado vale para o app inteiro (sidebar, tela inicial).
// TODO: trocar pelas chamadas HttpClient quando a API estiver pronta:
//   PUT    /perfil           (nome) e depois atualizar a sessão do AuthService
//   POST   /perfil/senha     (senhaAtual, novaSenha: a API confere a senha atual)
//   DELETE /perfil           (exclui a conta e todos os dados do casamento)
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly auth = inject(AuthService);
  private readonly nomeEditado = signal<string | null>(null);

  /** Nome exibido: o que a pessoa editou ou, se não editou, o da sessão. */
  readonly nome = computed(() => this.nomeEditado() ?? this.auth.sessao()?.nome ?? '');

  salvarNome(nome: string): Observable<string> {
    const limpo = nome.trim();
    this.nomeEditado.set(limpo);
    return of(limpo);
  }

  alterarSenha(_senhaAtual: string, _novaSenha: string): Observable<void> {
    return of(undefined);
  }

  excluirConta(): Observable<void> {
    return of(undefined);
  }
}

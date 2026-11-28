import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { API } from '../api/api.config';
import {
  AlterarSenhaRequest,
  AtualizarNomeRequest,
  ExcluirContaRequest,
  PerfilResposta,
} from '../api/perfil-api.model';
import { AuthService } from '../auth/auth.service';

// Perfil da pessoa logada, com a API:
//   PUT    /perfil        (nome)
//   POST   /perfil/senha  (senhaAtual, novaSenha: a API confere a senha atual)
//   DELETE /perfil        (senha no corpo: apaga a conta e todos os dados do casamento)
// O nome mostrado no app vem da sessão; ao salvar, a sessão é atualizada.
@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly nome = computed(() => this.auth.sessao()?.nome ?? '');

  salvarNome(nome: string): Observable<string> {
    const corpo: AtualizarNomeRequest = { nome: nome.trim() };
    return this.http.put<PerfilResposta>(`${API}/perfil`, corpo).pipe(
      tap((resposta) => this.auth.atualizarNome(resposta.nome)),
      map((resposta) => resposta.nome),
    );
  }

  alterarSenha(senhaAtual: string, novaSenha: string): Observable<void> {
    const corpo: AlterarSenhaRequest = { senhaAtual, novaSenha };
    return this.http.post<void>(`${API}/perfil/senha`, corpo);
  }

  excluirConta(senha: string): Observable<void> {
    const corpo: ExcluirContaRequest = { senha };
    return this.http.delete<void>(`${API}/perfil`, { body: corpo });
  }
}

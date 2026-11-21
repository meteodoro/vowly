import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../api/api.config';

// Recuperação de senha. A API responde 204 sempre que o e-mail tem formato válido,
// exista ele ou não, para não revelar quais e-mails estão cadastrados.
@Injectable({ providedIn: 'root' })
export class RecuperacaoSenhaService {
  private readonly http = inject(HttpClient);

  /** POST /api/auth/esqueci-senha: envia o link de redefinição por e-mail. */
  solicitar(email: string): Observable<void> {
    return this.http.post<void>(`${API}/auth/esqueci-senha`, { email });
  }

  /** POST /api/auth/redefinir-senha: troca a senha usando o token do link (uso único). */
  redefinir(email: string | null, token: string, novaSenha: string): Observable<void> {
    return this.http.post<void>(`${API}/auth/redefinir-senha`, { email, token, novaSenha });
  }
}

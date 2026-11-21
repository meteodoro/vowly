import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API } from '../api/api.config';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Só chamadas à nossa API levam o token
  const token = requisicao.url.startsWith(API) ? auth.token() : null;

  const comToken = token
    ? requisicao.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : requisicao;

  return proximo(comToken).pipe(
    catchError((erro: unknown) => {
      // Login, cadastro e recuperação de senha também respondem 401/400 por motivos próprios
      const ehRotaDeAuth = requisicao.url.startsWith(`${API}/auth/`);

      // Token vencido ou inválido: encerra a sessão e volta para o login, lembrando onde estava
      if (erro instanceof HttpErrorResponse && erro.status === 401 && !ehRotaDeAuth) {
        auth.sair(true, router.url);
      }

      return throwError(() => erro);
    }),
  );
};

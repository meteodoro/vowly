import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, catchError, of, tap, throwError } from 'rxjs';
import { API } from '../api/api.config';
import { Casamento, SalvarCasamentoRequest } from '../models/api.model';

@Service()
export class CasamentoService {
  private readonly http = inject(HttpClient);

  private readonly _casamento = signal<Casamento | null>(null);
  readonly casamento = this._casamento.asReadonly();

  // Devolve null quando o casal ainda não cadastrou o casamento (a API responde 404)
  obter(): Observable<Casamento | null> {
    return this.http.get<Casamento>(`${API}/casamento`).pipe(
      tap((casamento) => this._casamento.set(casamento)),
      catchError((erro: unknown) => {
        this._casamento.set(null);
        if (erro instanceof HttpErrorResponse && erro.status === 404) {
          return of(null);
        }
        return throwError(() => erro);
      }),
    );
  }

  criar(dados: SalvarCasamentoRequest) {
    return this.http
      .post<Casamento>(`${API}/casamento`, dados)
      .pipe(tap((casamento) => this._casamento.set(casamento)));
  }

  atualizar(dados: SalvarCasamentoRequest) {
    return this.http
      .put<Casamento>(`${API}/casamento`, dados)
      .pipe(tap((casamento) => this._casamento.set(casamento)));
  }
}

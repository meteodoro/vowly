import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../api/api.config';
import { ResumoFinanceiroApi } from '../api/dashboard-api.model';

// Resumo financeiro da tela inicial: os totais são calculados na API.
@Injectable({ providedIn: 'root' })
export class ResumoService {
  private readonly http = inject(HttpClient);

  obter(): Observable<ResumoFinanceiroApi> {
    return this.http.get<ResumoFinanceiroApi>(`${API}/dashboard/resumo`);
  }
}

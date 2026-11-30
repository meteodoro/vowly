import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API } from '../api/api.config';
import { Convidado, DadosConvidado, StatusConvite } from '../models/convidado.model';

function paraCorpo(dados: DadosConvidado): DadosConvidado {
  return {
    nome: dados.nome.trim(),
    grupo: dados.grupo,
    acompanhantes: dados.acompanhantes,
    status: dados.status,
  };
}

// Lista de convidados do casamento (gratuita para todos os planos).
@Injectable({ providedIn: 'root' })
export class ConvidadosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Convidado[]> {
    return this.http.get<Convidado[]>(`${API}/convidados`);
  }

  criar(dados: DadosConvidado): Observable<Convidado> {
    return this.http.post<Convidado>(`${API}/convidados`, paraCorpo(dados));
  }

  atualizar(id: number, dados: DadosConvidado): Observable<Convidado> {
    return this.http.put<Convidado>(`${API}/convidados/${id}`, paraCorpo(dados));
  }

  definirStatus(id: number, status: StatusConvite): Observable<Convidado> {
    return this.http.patch<Convidado>(`${API}/convidados/${id}/status`, { status });
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/convidados/${id}`);
  }
}

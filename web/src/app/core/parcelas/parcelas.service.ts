import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api.config';
import { ParcelaApi, ParcelaDoMesApi } from '../api/despesas-api.model';
import { Parcela } from '../models/parcela.model';
import { Despesa } from '../models/despesa.model';

function paraParcela(r: ParcelaDoMesApi): Parcela {
  return {
    id: r.id,
    despesaId: r.despesaId,
    descricao: r.despesaDescricao,
    categoria: r.categoriaNome,
    numero: r.numero,
    totalParcelas: r.totalParcelas,
    valor: r.valor,
    vencimento: r.dataVencimento,
    paga: r.paga,
  };
}

@Injectable({ providedIn: 'root' })
export class ParcelasService {
  private readonly http = inject(HttpClient);

  /** Todas as parcelas de todas as despesas (usado pela tela inicial e pelos avisos). */
  listar(): Observable<Parcela[]> {
    return this.http.get<ParcelaDoMesApi[]>(`${API}/parcelas`).pipe(map((l) => l.map(paraParcela)));
  }

  /** Parcelas que vencem no mês (de 1 a 12), pagas ou não. */
  listarDoMes(ano: number, mes: number): Observable<Parcela[]> {
    const params = new HttpParams().set('ano', ano).set('mes', mes);
    return this.http
      .get<ParcelaDoMesApi[]>(`${API}/parcelas`, { params })
      .pipe(map((l) => l.map(paraParcela)));
  }

  /**
   * Marca (POST pagar) ou desfaz (POST desfazer-pagamento) o pagamento.
   * A API atualiza o status da despesa junto. Devolve só o que mudou.
   */
  definirPagamento(id: number, paga: boolean): Observable<Pick<Parcela, 'id' | 'paga'>> {
    const acao = paga ? 'pagar' : 'desfazer-pagamento';
    return this.http
      .post<ParcelaApi>(`${API}/parcelas/${id}/${acao}`, {})
      .pipe(map((p) => ({ id: p.id, paga: p.paga })));
  }

  /** Todas as parcelas de uma despesa, de todos os meses. */
  listarDaDespesa(despesa: Pick<Despesa, 'id' | 'descricao' | 'categoria'>): Observable<Parcela[]> {
    return this.http.get<ParcelaApi[]>(`${API}/despesas/${despesa.id}/parcelas`).pipe(
      map((lista) =>
        lista.map((r) => ({
          id: r.id,
          despesaId: r.despesaId,
          descricao: despesa.descricao,
          categoria: despesa.categoria,
          numero: r.numero,
          totalParcelas: lista.length,
          valor: r.valor,
          vencimento: r.dataVencimento,
          paga: r.paga,
        })),
      ),
    );
  }
}

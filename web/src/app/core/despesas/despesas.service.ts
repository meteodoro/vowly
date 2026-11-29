import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api.config';
import {
  AtualizarDespesaApi,
  CriarDespesaApi,
  DespesaApi,
  StatusDespesaApi,
} from '../api/despesas-api.model';
import { Despesa, NovaDespesa, StatusDespesa } from '../models/despesa.model';
import { hojeIso } from '../parcelas/vencimentos.util';

const STATUS_DO_FRONT: Record<StatusDespesaApi, StatusDespesa> = {
  APagar: 'a_pagar',
  EmPagamento: 'em_pagamento',
  Paga: 'paga',
};

/** "Atrasada" não existe na API: é uma despesa não paga cujo próximo vencimento já passou. */
export function paraDespesa(r: DespesaApi, hoje: string): Despesa {
  let status = STATUS_DO_FRONT[r.status];
  if (status !== 'paga' && r.proximoVencimento && r.proximoVencimento < hoje) status = 'atrasada';

  return {
    id: r.id,
    descricao: r.descricao,
    categoriaId: r.categoriaId,
    categoria: r.categoriaNome,
    valor: r.valorTotal,
    // Só despesas antigas (sem parcelas) chegam sem data
    vencimento: r.proximoVencimento ?? hoje,
    status,
    parcelas: Math.max(1, r.quantidadeParcelas),
    fornecedorId: r.fornecedorId,
    observacoes: r.observacoes,
  };
}

export function paraCriarDespesaApi(dados: NovaDespesa): CriarDespesaApi {
  return {
    descricao: dados.descricao.trim(),
    valorTotal: dados.valorTotal,
    categoriaId: dados.categoriaId,
    quantidadeParcelas: dados.parcelas,
    primeiroVencimento: dados.primeiroVencimento,
    status: dados.parcelas === 1 && dados.status === 'paga' ? 'Paga' : 'APagar',
  };
}

@Injectable({ providedIn: 'root' })
export class DespesasService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Despesa[]> {
    return this.http
      .get<DespesaApi[]>(`${API}/despesas`)
      .pipe(map((lista) => lista.map((r) => paraDespesa(r, hojeIso()))));
  }

  /** Uma chamada só: a API grava a despesa e as parcelas juntas (à vista = 1 parcela). */
  criar(dados: NovaDespesa): Observable<Despesa> {
    const corpo = paraCriarDespesaApi(dados);
    return this.http.post<DespesaApi>(`${API}/despesas`, corpo).pipe(map((r) => paraDespesa(r, hojeIso())));
  }

  /**
   * Recebe a despesa atual para devolver fornecedor e observações (a API os trocaria por vazio).
   * Parcelada: o valor não muda (a API recusa) e o status segue as parcelas.
   */
  atualizar(atual: Despesa, dados: NovaDespesa): Observable<Despesa> {
    const aVista = atual.parcelas === 1;
    const corpo: AtualizarDespesaApi = {
      descricao: dados.descricao.trim(),
      valorTotal: aVista ? dados.valorTotal : atual.valor,
      categoriaId: dados.categoriaId,
      fornecedorId: atual.fornecedorId,
      observacoes: atual.observacoes,
      primeiroVencimento: aVista ? dados.primeiroVencimento : null,
      status: aVista && dados.status === 'paga' ? 'Paga' : 'APagar',
    };
    return this.http
      .put<DespesaApi>(`${API}/despesas/${atual.id}`, corpo)
      .pipe(map((r) => paraDespesa(r, hojeIso())));
  }

  /** As parcelas são apagadas junto, pela API. */
  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/despesas/${id}`);
  }
}

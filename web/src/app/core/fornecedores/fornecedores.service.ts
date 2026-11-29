import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../api/api.config';
import {
  ContratacaoApi,
  ContratarFornecedorApi,
  FornecedorApi,
  SalvarFornecedorApi,
  StatusFornecedorApi,
} from '../api/fornecedores-api.model';
import { paraCriarDespesaApi, paraDespesa } from '../despesas/despesas.service';
import { Despesa, NovaDespesa } from '../models/despesa.model';
import { DadosFornecedor, Fornecedor, StatusFornecedor } from '../models/fornecedor.model';
import { hojeIso } from '../parcelas/vencimentos.util';

const STATUS_DO_FRONT: Record<StatusFornecedorApi, StatusFornecedor> = {
  Cotando: 'cotando',
  Contratado: 'contratado',
  Descartado: 'descartado',
};

const STATUS_DA_API: Record<StatusFornecedor, StatusFornecedorApi> = {
  cotando: 'Cotando',
  contratado: 'Contratado',
  descartado: 'Descartado',
};

function paraFornecedor(r: FornecedorApi): Fornecedor {
  return {
    id: r.id,
    nome: r.nome,
    categoria: r.servico,
    status: STATUS_DO_FRONT[r.status],
    contato: r.contato,
    telefone: r.telefone,
    email: r.email,
    observacoes: r.observacoes,
    valorOrcado: r.valorOrcado,
    condicoesPagamento: r.condicoesPagamento,
    pros: r.pros,
    contras: r.contras,
  };
}

function paraCorpo(dados: DadosFornecedor): SalvarFornecedorApi {
  return {
    nome: dados.nome.trim(),
    servico: dados.categoria,
    status: STATUS_DA_API[dados.status],
    contato: dados.contato,
    telefone: dados.telefone,
    email: dados.email,
    observacoes: dados.observacoes,
    valorOrcado: dados.valorOrcado,
    condicoesPagamento: dados.condicoesPagamento,
    pros: dados.pros,
    contras: dados.contras,
  };
}

export interface ResultadoContratacao {
  escolhido: Fornecedor;
  /** Null na contratação direta (sem comparação). */
  descartado: Fornecedor | null;
  despesa: Despesa;
}

// Fornecedores do casamento (Premium: a API responde 403 para o plano gratuito).
@Injectable({ providedIn: 'root' })
export class FornecedoresService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Fornecedor[]> {
    return this.http.get<FornecedorApi[]>(`${API}/fornecedores`).pipe(map((lista) => lista.map(paraFornecedor)));
  }

  criar(dados: DadosFornecedor): Observable<Fornecedor> {
    return this.http.post<FornecedorApi>(`${API}/fornecedores`, paraCorpo(dados)).pipe(map(paraFornecedor));
  }

  atualizar(id: number, dados: DadosFornecedor): Observable<Fornecedor> {
    return this.http.put<FornecedorApi>(`${API}/fornecedores/${id}`, paraCorpo(dados)).pipe(map(paraFornecedor));
  }

  /** As despesas ligadas ao fornecedor continuam (a API só solta o vínculo). */
  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/fornecedores/${id}`);
  }

  /**
   * Uma chamada só: a API marca o escolhido como contratado, o outro (se houver) como descartado
   * e cria a despesa ligada ao escolhido, tudo na mesma transação.
   */
  contratar(escolhidoId: number, descartadoId: number | null, despesa: NovaDespesa): Observable<ResultadoContratacao> {
    const corpo: ContratarFornecedorApi = { descartadoId, despesa: paraCriarDespesaApi(despesa) };

    return this.http.post<ContratacaoApi>(`${API}/fornecedores/${escolhidoId}/contratar`, corpo).pipe(
      map((r) => ({
        escolhido: paraFornecedor(r.escolhido),
        descartado: r.descartado ? paraFornecedor(r.descartado) : null,
        despesa: paraDespesa(r.despesa, hojeIso()),
      })),
    );
  }
}

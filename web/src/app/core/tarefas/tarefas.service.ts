import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { API } from '../api/api.config';
import { CriarTarefasLoteApi, DefinirConclusaoApi, SalvarTarefaApi, TarefaApi } from '../api/tarefas-api.model';
import { DadosCasamentoService } from '../casamento/dados-casamento.service';
import { DadosTarefa, IdEtapa, Tarefa } from '../models/tarefa.model';
import { hojeIso } from '../parcelas/vencimentos.util';
import { ETAPAS } from './checklist-pronto';
import { prazoDoChecklist } from './tarefas.util';

function paraTarefa(r: TarefaApi): Tarefa {
  return {
    id: r.id,
    titulo: r.titulo,
    prazo: r.prazo,
    responsavel: r.responsavel,
    concluida: r.concluida,
    etapa: r.etapa as IdEtapa | null,
  };
}

function paraCorpo(dados: DadosTarefa): SalvarTarefaApi {
  return {
    titulo: dados.titulo.trim(),
    prazo: dados.prazo,
    responsavel: dados.responsavel,
    etapa: dados.etapa,
  };
}

// Checklist de tarefas (Premium: a API responde 403 para o plano gratuito).
@Injectable({ providedIn: 'root' })
export class TarefasService {
  private readonly http = inject(HttpClient);
  private readonly casamentoService = inject(DadosCasamentoService);

  listar(): Observable<Tarefa[]> {
    return this.http.get<TarefaApi[]>(`${API}/tarefas`).pipe(map((lista) => lista.map(paraTarefa)));
  }

  /** Data do casamento (aaaa-mm-dd), usada para calcular os prazos do checklist pronto. */
  dataDoCasamento(): Observable<string> {
    return of(this.casamentoService.casamento().data);
  }

  /**
   * Cria as tarefas do checklist pronto. O conteúdo e os prazos são calculados aqui (prazos que já
   * passaram entram sem prazo); a API grava tudo de uma vez e ignora o que já existe na mesma etapa
   * com o mesmo título. Devolve só as tarefas criadas.
   */
  aplicarChecklistPronto(dataCasamento: string): Observable<Tarefa[]> {
    const hoje = hojeIso();
    const corpo: CriarTarefasLoteApi = {
      tarefas: ETAPAS.flatMap((etapa) =>
        etapa.tarefas.map((modelo) => ({
          titulo: modelo.titulo,
          prazo: prazoDoChecklist(dataCasamento, modelo.diasAntes, hoje),
          etapa: etapa.id as string,
        })),
      ),
    };

    return this.http.post<TarefaApi[]>(`${API}/tarefas/lote`, corpo).pipe(map((lista) => lista.map(paraTarefa)));
  }

  criar(dados: DadosTarefa): Observable<Tarefa> {
    return this.http.post<TarefaApi>(`${API}/tarefas`, paraCorpo(dados)).pipe(map(paraTarefa));
  }

  atualizar(id: number, dados: DadosTarefa): Observable<Tarefa> {
    return this.http.put<TarefaApi>(`${API}/tarefas/${id}`, paraCorpo(dados)).pipe(map(paraTarefa));
  }

  definirConclusao(id: number, concluida: boolean): Observable<Tarefa> {
    const corpo: DefinirConclusaoApi = { concluida };
    return this.http.patch<TarefaApi>(`${API}/tarefas/${id}/conclusao`, corpo).pipe(map(paraTarefa));
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/tarefas/${id}`);
  }
}

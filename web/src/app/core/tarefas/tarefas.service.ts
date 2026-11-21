import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { AssinaturaService } from '../assinatura/assinatura.service';
import { DadosCasamentoService } from '../casamento/dados-casamento.service';
import { exigirPremium } from '../assinatura/premium.util';
import { DadosTarefa, Tarefa } from '../models/tarefa.model';
import { hojeIso, somarDias } from '../parcelas/vencimentos.util';
import { ETAPAS } from './checklist-pronto';
import { prazoDoChecklist } from './tarefas.util';

// Dados de exemplo, com prazos relativos a hoje. TODO: trocar pelas chamadas HttpClient quando a
// API estiver pronta (GET/POST /tarefas, PUT/DELETE /tarefas/{id} e PATCH /tarefas/{id}/conclusao).
// A API também precisa recusar (403) quem não é Premium.
const hoje = hojeIso();
const em = (dias: number): string => somarDias(hoje, dias);

const EXEMPLOS: Tarefa[] = [
  { id: 1, titulo: 'Conversar com a família sobre os convidados', prazo: em(12), responsavel: 'Maria', concluida: false, etapa: null },
  { id: 2, titulo: 'Montar a playlist da recepção', prazo: null, responsavel: null, concluida: false, etapa: null },
  { id: 3, titulo: 'Comprar os sapatos', prazo: em(-5), responsavel: 'Maria', concluida: true, etapa: null },
];

@Injectable({ providedIn: 'root' })
export class TarefasService {
  private readonly assinaturaService = inject(AssinaturaService);
  private readonly casamentoService = inject(DadosCasamentoService);
  private readonly banco: Tarefa[] = EXEMPLOS.map((t) => ({ ...t }));
  private proximoId = 100;

  listar(): Observable<Tarefa[]> {
    return this.premium(() => of(this.banco.map((t) => ({ ...t }))));
  }

  /** Data do casamento (aaaa-mm-dd), usada para calcular os prazos do checklist pronto. */
  dataDoCasamento(): Observable<string> {
    return this.premium(() => of(this.casamentoService.casamento().data));
  }

  /**
   * Adiciona as tarefas do checklist pronto, com prazos calculados a partir da data do casamento.
   * Tarefas que já existem na mesma etapa (mesmo título) não são repetidas, e as que teriam prazo
   * no passado entram sem prazo. TODO: na API, um endpoint único (ex.: POST /tarefas/checklist-pronto)
   * que cria tudo numa transação e devolve as tarefas criadas.
   */
  aplicarChecklistPronto(dataCasamento: string): Observable<Tarefa[]> {
    return this.premium(() => {
      const chave = (etapa: string | null, titulo: string): string => `${etapa}|${titulo.trim().toLowerCase()}`;
      const existentes = new Set(this.banco.map((t) => chave(t.etapa, t.titulo)));
      const hojeAgora = hojeIso();
      const criadas: Tarefa[] = [];

      for (const etapa of ETAPAS) {
        for (const modelo of etapa.tarefas) {
          if (existentes.has(chave(etapa.id, modelo.titulo))) continue;

          const nova: Tarefa = {
            id: this.proximoId++,
            titulo: modelo.titulo,
            prazo: prazoDoChecklist(dataCasamento, modelo.diasAntes, hojeAgora),
            responsavel: null,
            concluida: false,
            etapa: etapa.id,
          };
          this.banco.push(nova);
          criadas.push({ ...nova });
        }
      }
      return of(criadas);
    });
  }

  criar(dados: DadosTarefa): Observable<Tarefa> {
    return this.premium(() => {
      const nova: Tarefa = { id: this.proximoId++, ...dados, titulo: dados.titulo.trim(), concluida: false };
      this.banco.push(nova);
      return of({ ...nova });
    });
  }

  atualizar(id: number, dados: DadosTarefa): Observable<Tarefa> {
    return this.premium(() => {
      const atual = this.banco.find((t) => t.id === id);
      if (!atual) return throwError(() => new Error('Tarefa não encontrada.'));

      Object.assign(atual, { ...dados, titulo: dados.titulo.trim() });
      return of({ ...atual });
    });
  }

  definirConclusao(id: number, concluida: boolean): Observable<Tarefa> {
    return this.premium(() => {
      const atual = this.banco.find((t) => t.id === id);
      if (!atual) return throwError(() => new Error('Tarefa não encontrada.'));

      atual.concluida = concluida;
      return of({ ...atual });
    });
  }

  excluir(id: number): Observable<void> {
    return this.premium(() => {
      const indice = this.banco.findIndex((t) => t.id === id);
      if (indice < 0) return throwError(() => new Error('Tarefa não encontrada.'));

      this.banco.splice(indice, 1);
      return of(undefined);
    });
  }

  private premium<T>(operacao: () => Observable<T>): Observable<T> {
    return exigirPremium(this.assinaturaService, 'O checklist de tarefas', operacao);
  }
}

import { Tarefa } from '../models/tarefa.model';
import { somarDias } from '../parcelas/vencimentos.util';

export type SituacaoTarefa = 'concluida' | 'atrasada' | 'proxima' | 'futura' | 'sem_prazo';

/** Quantos dias à frente uma tarefa é considerada "próxima" (e entra nos avisos). */
export const DIAS_TAREFA_PROXIMA = 7;

/** Dias entre duas datas aaaa-mm-dd (positivo quando "depois" vem depois de "antes"). */
export function diasEntre(antes: string, depois: string): number {
  const [a1, m1, d1] = antes.split('-').map(Number);
  const [a2, m2, d2] = depois.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

export function situacaoDaTarefa(tarefa: Pick<Tarefa, 'concluida' | 'prazo'>, hoje: string): SituacaoTarefa {
  if (tarefa.concluida) return 'concluida';
  if (!tarefa.prazo) return 'sem_prazo';
  if (tarefa.prazo < hoje) return 'atrasada';
  return tarefa.prazo <= somarDias(hoje, DIAS_TAREFA_PROXIMA) ? 'proxima' : 'futura';
}

/** "Atrasada há 3 dias", "Hoje", "Amanhã", "Em 4 dias" ou a data (dd/mm) quando está longe. */
export function rotuloDoPrazo(prazo: string, hoje: string): string {
  const dias = diasEntre(hoje, prazo);
  if (dias < 0) return dias === -1 ? 'Atrasada há 1 dia' : `Atrasada há ${-dias} dias`;
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  if (dias <= DIAS_TAREFA_PROXIMA) return `Em ${dias} dias`;

  const [, mes, dia] = prazo.split('-');
  return `${dia}/${mes}`;
}

/** Pendentes primeiro; dentro de cada grupo, por prazo (sem prazo por último) e depois pela ordem de criação. */
export function ordenarTarefas(a: Tarefa, b: Tarefa): number {
  if (a.concluida !== b.concluida) return a.concluida ? 1 : -1;
  if (a.prazo !== b.prazo) {
    if (a.prazo === null) return 1;
    if (b.prazo === null) return -1;
    return a.prazo.localeCompare(b.prazo);
  }
  return a.id - b.id;
}

/**
 * Prazo de uma tarefa do checklist pronto: a data do casamento menos os dias da tarefa.
 * Se esse dia já passou, devolve null: a tarefa entra sem prazo em vez de nascer atrasada.
 */
export function prazoDoChecklist(dataCasamento: string, diasAntes: number, hoje: string): string | null {
  const prazo = somarDias(dataCasamento, -diasAntes);
  return prazo < hoje ? null : prazo;
}

/** Dentro de uma etapa as tarefas seguem a ordem do checklist; as concluídas vão para o fim. */
export function ordenarNaEtapa(a: Tarefa, b: Tarefa): number {
  if (a.concluida !== b.concluida) return a.concluida ? 1 : -1;
  return a.id - b.id;
}

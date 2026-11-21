import { diasEntre } from '../tarefas/tarefas.util';

/** "2027-05-15" vira uma Date no fuso local, sem o deslocamento de um dia que o fuso UTC causaria. */
export function dataDeIso(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Dias que faltam para o casamento (0 se já passou ou é hoje). */
export function diasParaOCasamento(dataCasamento: string, hoje: string): number {
  return Math.max(0, diasEntre(hoje, dataCasamento));
}

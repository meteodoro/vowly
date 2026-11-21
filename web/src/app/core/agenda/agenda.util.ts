import { Compromisso } from '../models/compromisso.model';

/** "19:00" vira "19h" e "10:30" vira "10h30". Sem hora, devolve texto vazio. */
export function formatarHora(hora: string | null): string {
  if (!hora) return '';
  const [horas, minutos] = hora.split(':');
  return minutos === '00' ? `${Number(horas)}h` : `${Number(horas)}h${minutos}`;
}

/** "2026-11-07" vira "07/11". */
export function formatarDiaMes(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

/** "2026-11-14" vira "Sábado, 14 de novembro". */
export function rotuloDia(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const texto = new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Ordena por data e, no mesmo dia, por hora (sem hora vem primeiro). */
export function ordenarCompromissos(a: Compromisso, b: Compromisso): number {
  return (
    a.data.localeCompare(b.data) ||
    (a.hora ?? '').localeCompare(b.hora ?? '') ||
    a.id - b.id
  );
}

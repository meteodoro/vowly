import { Convidado, GrupoConvidado, StatusConvite } from '../models/convidado.model';

export const GRUPOS: { valor: GrupoConvidado; rotulo: string }[] = [
  { valor: 'Familia', rotulo: 'Família' },
  { valor: 'Amigos', rotulo: 'Amigos' },
  { valor: 'Trabalho', rotulo: 'Trabalho' },
  { valor: 'Outros', rotulo: 'Outros' },
];

export const STATUS: { valor: StatusConvite; rotulo: string; classe: string }[] = [
  { valor: 'NaoConvidado', rotulo: 'Não convidado', classe: 'bg-bege/40 text-carvao/70' },
  { valor: 'Convidado', rotulo: 'Convidado', classe: 'bg-[#E6C579]/40 text-[#8A6A1E]' },
  { valor: 'Confirmado', rotulo: 'Confirmado', classe: 'bg-[#A7B88F]/30 text-[#4F6038]' },
  { valor: 'Recusou', rotulo: 'Recusou', classe: 'bg-[#D98F86]/25 text-[#A8564C]' },
];

export function rotuloDoGrupo(grupo: GrupoConvidado): string {
  return GRUPOS.find((g) => g.valor === grupo)?.rotulo ?? grupo;
}

export function classeDoStatus(status: StatusConvite): string {
  return STATUS.find((s) => s.valor === status)?.classe ?? '';
}

/** Quantas pessoas o convite representa: o convidado mais os acompanhantes. */
export function pessoasDoConvite(convidado: Convidado): number {
  return 1 + convidado.acompanhantes;
}

/** Minúsculas e sem acento, para a busca por nome. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

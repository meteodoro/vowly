import { Parcela } from '../models/parcela.model';

/** Situação de uma parcela. "Atrasada" e "a vencer" são calculadas a partir da data. */
export type StatusParcela = 'paga' | 'atrasada' | 'a_vencer' | 'pendente';

/** Parcelas que vencem nesse prazo (em dias) aparecem como "a vencer". */
const DIAS_A_VENCER = 7;

const LETRAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export interface DiaDoMes {
  dia: number;
  /** Data no formato ISO (aaaa-mm-dd). */
  iso: string;
  /** Inicial do dia da semana (D, S, T, Q, Q, S, S). */
  letra: string;
}

function dois(numero: number): string {
  return String(numero).padStart(2, '0');
}

function montarIso(ano: number, mes: number, dia: number): string {
  return `${ano}-${dois(mes)}-${dois(dia)}`;
}

export function hojeIso(): string {
  const agora = new Date();
  return montarIso(agora.getFullYear(), agora.getMonth() + 1, agora.getDate());
}

export function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia + dias);
  return montarIso(data.getFullYear(), data.getMonth() + 1, data.getDate());
}

export function statusDaParcela(
  parcela: Pick<Parcela, 'paga' | 'vencimento'>,
  hoje: string = hojeIso(),
): StatusParcela {
  if (parcela.paga) return 'paga';
  if (parcela.vencimento < hoje) return 'atrasada';
  if (parcela.vencimento <= somarDias(hoje, DIAS_A_VENCER)) return 'a_vencer';
  return 'pendente';
}

/** Dias de um mês (mês de 1 a 12), com a inicial do dia da semana. */
export function diasDoMes(ano: number, mes: number): DiaDoMes[] {
  const total = new Date(ano, mes, 0).getDate();

  return Array.from({ length: total }, (_, i) => {
    const dia = i + 1;
    return {
      dia,
      iso: montarIso(ano, mes, dia),
      letra: LETRAS_SEMANA[new Date(ano, mes - 1, dia).getDay()],
    };
  });
}

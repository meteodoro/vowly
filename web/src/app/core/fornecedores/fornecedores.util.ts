import { DadosFornecedor, Fornecedor } from '../models/fornecedor.model';

/** Link do WhatsApp a partir de um telefone brasileiro; null se o número estiver incompleto. */
export function linkWhatsapp(telefone: string | null): string | null {
  const digitos = (telefone ?? '').replace(/\D/g, '');
  const completo = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`;
  const semPais = completo.slice(2);
  return semPais.length === 10 || semPais.length === 11 ? `https://wa.me/${completo}` : null;
}

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Os campos editáveis de um fornecedor (tudo menos o id), para reenviar com uma alteração. */
export function paraDados(fornecedor: Fornecedor): DadosFornecedor {
  const { id: _id, ...dados } = fornecedor;
  return { ...dados, pros: [...dados.pros], contras: [...dados.contras] };
}

export interface ComparacaoValores {
  situacao: 'sem_valor' | 'igual' | 'diferente';
  /** Posição (0 ou 1) do fornecedor mais barato; null quando não há diferença a mostrar. */
  menor: 0 | 1 | null;
  /** Quanto o mais caro custa a mais, em reais. */
  diferenca: number;
  /** Diferença em relação ao valor mais alto, de 0 a 100. */
  percentual: number;
}

export function compararValores(a: number | null, b: number | null): ComparacaoValores {
  if (a === null || b === null) return { situacao: 'sem_valor', menor: null, diferenca: 0, percentual: 0 };
  if (a === b) return { situacao: 'igual', menor: null, diferenca: 0, percentual: 0 };

  const maior = Math.max(a, b);
  const diferenca = Math.round(Math.abs(a - b) * 100) / 100;
  return {
    situacao: 'diferente',
    menor: a < b ? 0 : 1,
    diferenca,
    percentual: maior > 0 ? Math.round((diferenca / maior) * 100) : 0,
  };
}

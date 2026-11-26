import { Assinatura, Plano } from '../models/assinatura.model';
import { LIMITE_GRATUITO } from './assinatura.service';

// Textos dos planos. Preço do Premium e limite do gratuito vêm da API (planosDisponiveis).
export const PLANOS: Plano[] = [
  {
    id: 'gratuito',
    nome: 'Gratuito',
    preco: `Até ${LIMITE_GRATUITO} despesas`,
    beneficios: ['Controle financeiro básico', 'Calendário de compromissos'],
  },
  {
    id: 'premium',
    nome: 'Premium',
    preco: 'R$ 19,90/mês',
    destaque: 'Mais completo',
    beneficios: ['Despesas ilimitadas', 'Checklist de tarefas', 'Lista de fornecedores'],
  },
];

const moeda = (valor: number): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);

/**
 * Planos com os valores da API. Com o Premium vigente a API não informa o limite do gratuito
 * (vem null), então o texto do gratuito usa o limite padrão.
 */
export function planosDisponiveis(assinatura: Assinatura | null): Plano[] {
  if (!assinatura) return PLANOS;

  const limite = assinatura.limiteDespesas ?? LIMITE_GRATUITO;

  return PLANOS.map((plano) =>
    plano.id === 'premium'
      ? { ...plano, preco: `${moeda(assinatura.precoPremium)}/mês` }
      : { ...plano, preco: `Até ${limite} despesas` },
  );
}

import { Plano } from '../models/assinatura.model';

// TODO: se os preços e benefícios vierem da API, trocar esta constante por uma chamada.
export const PLANOS: Plano[] = [
  {
    id: 'gratuito',
    nome: 'Gratuito',
    preco: 'Até 20 despesas',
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

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PLANOS } from '../../core/assinatura/planos';

interface ItemMenu {
  rotulo: string;
  id: string;
}

interface Diferencial {
  titulo: string;
  texto: string;
  caminhos: string[];
}

interface CartaoResumo {
  rotulo: string;
  valor: string;
  pct?: number;
  cor?: string;
}

interface ParcelaExemplo {
  descricao: string;
  vencimento: string;
  valor: string;
  cor: string;
}

interface Pergunta {
  pergunta: string;
  resposta: string;
}

const BENEFICIOS_GRATUITO_PADRAO = [
  'Até 20 despesas',
  'Dashboard financeiro',
  'Parcelas e vencimentos',
  'Agenda de compromissos',
];

// Página pública (antes do login): apresenta o Vowly Planner e leva para entrar ou cadastrar.
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './landing.page.html',
})
export class LandingPage {
  protected readonly anoAtual = new Date().getFullYear();

  protected readonly menu: ItemMenu[] = [
    { rotulo: 'Funcionalidades', id: 'funcionalidades' },
    { rotulo: 'Planos', id: 'planos' },
    { rotulo: 'Sobre', id: 'sobre' },
    { rotulo: 'Perguntas frequentes', id: 'faq' },
  ];

  /** Faixa de diferenciais. Os ícones usam o mesmo traço fino do restante do app (viewBox 24). */
  protected readonly diferenciais: Diferencial[] = [
    {
      titulo: 'Controle financeiro',
      texto: 'Orçamento, pago e a pagar sempre à vista.',
      caminhos: [
        'M9 4h6l-1.2 2.5h-3.6z',
        'M12 6.5c4.5 0 7 3 7 6.5 0 3.5-2.5 6-7 6s-7-2.5-7-6c0-3.5 2.5-6.5 7-6.5z',
      ],
    },
    {
      titulo: 'Agenda de compromissos',
      texto: 'Provas, degustações e reuniões com lembretes.',
      caminhos: [
        'M6 5h12a2.5 2.5 0 0 1 2.5 2.5v10A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10A2.5 2.5 0 0 1 6 5z',
        'M3.5 10h17M8 3v4M16 3v4',
      ],
    },
    {
      titulo: 'Parcelas e vencimentos',
      texto: 'Veja o que vence em cada mês e marque como paga.',
      caminhos: [
        'M6 6h12a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 18 18H6a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 6 6z',
        'M3.5 10h17M7 14.5h3',
      ],
    },
    {
      titulo: 'Fornecedores e checklist',
      texto: 'Contatos e tarefas organizados, no plano Premium.',
      caminhos: [
        'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11z',
        'M3 19c0-3 2.7-5 6-5s6 2 6 5',
        'M16 5.2a3 3 0 0 1 0 5.6M18 14.2c1.8.6 3 2.2 3 4.8',
      ],
    },
    {
      titulo: 'Assistente com IA',
      texto: 'Conecte seus dados a um assistente de IA e peça análises.',
      caminhos: [
        'M12 3.5l1.9 5.3 5.3 1.9-5.3 1.9L12 17.9l-1.9-5.3-5.3-1.9 5.3-1.9z',
        'M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
      ],
    },
  ];

  // ---------- Prévia do painel (dados fictícios, só ilustração) ----------
  protected readonly cartoesPrevia: CartaoResumo[] = [
    { rotulo: 'Orçamento total', valor: 'R$ 60.000,00' },
    { rotulo: 'Comprometido', valor: 'R$ 57.200,00', pct: 95, cor: 'linear-gradient(to right, #B88B44, #D9B98A)' },
    { rotulo: 'Pago', valor: 'R$ 38.470,00', pct: 64, cor: '#A7B88F' },
    { rotulo: 'A pagar', valor: 'R$ 18.730,00', pct: 31, cor: '#D98F86' },
  ];

  protected readonly parcelasPrevia: ParcelaExemplo[] = [
    { descricao: 'Buffet – 2ª parcela', vencimento: '05/12/2026', valor: 'R$ 3.000,00', cor: '#B88B44' },
    { descricao: 'Decoração – 1ª parcela', vencimento: '05/12/2026', valor: 'R$ 1.500,00', cor: '#B88B44' },
    { descricao: 'Fotografia – 1ª parcela', vencimento: '15/12/2026', valor: 'R$ 2.000,00', cor: '#A7B88F' },
  ];

  // ---------- Planos ----------
  protected readonly precoPremium = 'R$ 19,90';
  protected readonly beneficiosGratuito =
    PLANOS.find((plano) => plano.id === 'gratuito')?.beneficios ?? BENEFICIOS_GRATUITO_PADRAO;
  protected readonly beneficiosPremium = PLANOS.find((plano) => plano.id === 'premium')?.beneficios ?? [];

  protected readonly perguntas: Pergunta[] = [
    {
      pergunta: 'O Vowly Planner é gratuito?',
      resposta: `Você pode começar de graça. O plano Gratuito permite cadastrar até 20 despesas e já inclui o painel financeiro, parcelas e vencimentos e a agenda de compromissos. Quando precisar de mais espaço, o Premium, por ${this.precoPremium} por mês, remove o limite e libera as ferramentas extras.`,
    },
    {
      pergunta: 'O que o Premium oferece a mais?',
      resposta:
        'Despesas sem limite, checklist de tarefas e cadastro de fornecedores. É o plano para quem quer planejar o casamento inteiro no Vowly, do primeiro orçamento ao último pagamento.',
    },
    {
      pergunta: 'Como funciona o checklist?',
      resposta:
        'Você já começa com um checklist pronto, com as principais tarefas de um casamento. Se faltar algo, é só cadastrar tarefas próprias, cada uma com prazo e status, para acompanhar tudo do seu jeito.',
    },
    {
      pergunta: 'Posso comparar fornecedores?',
      resposta:
        'Pode. Cadastre as opções de cada serviço, compare lado a lado e, ao fechar com um fornecedor, a despesa é criada automaticamente, sem precisar digitar tudo de novo.',
    },
    {
      pergunta: 'Como funciona o parcelamento?',
      resposta:
        'Informe o valor, o número de parcelas e o primeiro vencimento, e o Vowly gera todas as parcelas com as datas de cada mês. A soma sempre fecha no valor exato da despesa. Conforme você marca as parcelas como pagas, o saldo é atualizado na hora, e a despesa passa a “paga” quando a última é quitada.',
    },
    {
      pergunta: 'Como sei se estou dentro do orçamento?',
      resposta:
        'O painel mostra quanto está comprometido, quanto já foi pago, quanto falta pagar e o saldo, tudo calculado sem você fazer conta. Quando você chega a 90% do orçamento aparece um alerta, e se ele for ultrapassado o painel mostra exatamente quanto passou.',
    },
    {
      pergunta: 'Vou ser avisada de parcelas e compromissos?',
      resposta:
        'Sim. Os avisos aparecem dentro do app: parcelas que vão vencer ou já atrasaram, e os compromissos dos próximos dias, como prova de vestido, degustação e reuniões.',
    },
    {
      pergunta: 'Posso cancelar o Premium quando quiser?',
      resposta:
        'Sim, a qualquer momento, pelo próprio app. Suas despesas continuam salvas, e o Premium segue ativo até o fim do período contratado. Depois disso você volta ao plano Gratuito e continua vendo tudo; só os novos cadastros passam a respeitar o limite de 20 despesas.',
    },
    {
      pergunta: 'Posso conectar meus dados a um assistente de IA?',
      resposta:
        'Sim. O Vowly pode ser conectado ao seu assistente de IA, como o Claude, para você perguntar coisas como “quanto ainda falta pagar?” ou “quais parcelas vencem este mês?”. A conexão é somente leitura: o assistente consulta seus dados, mas não altera nada.',
    },
  ];

  protected rolarPara(id: string): void {
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  }
}

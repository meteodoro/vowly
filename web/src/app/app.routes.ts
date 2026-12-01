import { Routes } from '@angular/router';
import { perfilGuard, visitanteGuard } from './core/auth/auth.guard';
import { casamentoGuard, semCasamentoGuard } from './core/casamento/casamento.guard';

export const routes: Routes = [
  {
    path: 'entrar',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./features/auth/entrar.page').then((m) => m.EntrarPage),
  },
  {
    path: 'esqueci-senha',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./features/auth/esqueci-senha.page').then((m) => m.EsqueciSenhaPage),
  },
  {
    // Sem visitanteGuard: o link do e-mail pode ser aberto por quem já está logado
    path: 'redefinir-senha',
    loadComponent: () => import('./features/auth/redefinir-senha.page').then((m) => m.RedefinirSenhaPage),
  },

  // Home pública (quem já está logado vai direto para a página inicial do perfil)
  {
    path: '',
    pathMatch: 'full',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./features/landing/landing.page').then((m) => m.LandingPage),
  },

  // Onboarding do casal (tela cheia, fora do shell)
  {
    path: 'boas-vindas',
    canActivate: [perfilGuard('Casal'), semCasamentoGuard],
    loadComponent: () =>
      import('./features/onboarding/boas-vindas.page').then((m) => m.BoasVindasPage),
  },

  // Telas do casal
  {
    path: '',
    canActivate: [perfilGuard('Casal'), casamentoGuard],
    loadComponent: () => import('./features/shell/shell.layout').then((m) => m.ShellLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resumo' },
      {
        path: 'resumo',
        loadComponent: () =>
          import('./features/inicio/inicio.page').then((m) => m.InicioPage),
      },
      {
        path: 'despesas',
        loadComponent: () => import('./features/despesas/despesas.page').then((m) => m.DespesasPage),
      },
      {
        path: 'parcelas',
        loadComponent: () => import('./features/parcelas/parcelas.page').then((m) => m.ParcelasPage),
      },
      {
        path: 'agenda',
        loadComponent: () => import('./features/agenda/agenda.page').then((m) => m.AgendaPage),
      },
      {
        path: 'convidados',
        loadComponent: () =>
          import('./features/convidados/convidados.page').then((m) => m.ConvidadosPage),
      },
      {
        path: 'plano',
        loadComponent: () => import('./features/assinatura/assinatura.page').then((m) => m.AssinaturaPage),
      },
      {
        path: 'fornecedores',
        loadComponent: () => import('./features/fornecedores/fornecedores.page').then((m) => m.FornecedoresPage),
      },
      {
        path: 'tarefas',
        loadComponent: () =>
          import('./features/tarefas/tarefas.page').then((m) => m.TarefasPage),
      },
      {
        path: 'configuracoes',
        loadComponent: () =>
          import('./features/configuracoes/configuracoes.page').then((m) => m.ConfiguracoesPage),
      },
      {
        path: 'agente-ia',
        loadComponent: () => import('./features/agente-ia/agente-ia.page').then((m) => m.AgenteIaPage),
      },
    ],
  },

  // Painel da empresa
  {
    path: 'admin',
    canActivate: [perfilGuard('Admin')],
    loadComponent: () => import('./features/admin/admin.page').then((m) => m.AdminPage),
  },

  { path: '**', redirectTo: '' },
];

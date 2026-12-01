import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { diasParaOCasamento } from '../../../core/casamento/casamento.util';
import { DadosCasamentoService } from '../../../core/casamento/dados-casamento.service';
import { PerfilService } from '../../../core/perfil/perfil.service';
import { iniciaisDoNome } from '../../../core/perfil/perfil.util';
import { hojeIso } from '../../../core/parcelas/vencimentos.util';

interface ItemMenu {
  rotulo: string;
  rota: string;
  icone: 'inicio' | 'despesas' | 'parcelas' | 'agenda' | 'convidados' | 'tarefas' | 'fornecedores' | 'agente' | 'plano';
  exato?: boolean;
}

// Menu lateral. As rotas seguem as do app.routes.ts.
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly auth = inject(AuthService);
  private readonly casamentoService = inject(DadosCasamentoService);
  private readonly perfilService = inject(PerfilService);

  protected readonly itens: ItemMenu[] = [
    { rotulo: 'Início', rota: '/resumo', icone: 'inicio', exato: true },
    { rotulo: 'Despesas', rota: '/despesas', icone: 'despesas' },
    { rotulo: 'Parcelas', rota: '/parcelas', icone: 'parcelas' },
    { rotulo: 'Agenda', rota: '/agenda', icone: 'agenda' },
    { rotulo: 'Convidados', rota: '/convidados', icone: 'convidados' },
    { rotulo: 'Checklist', rota: '/tarefas', icone: 'tarefas' },
    { rotulo: 'Fornecedores', rota: '/fornecedores', icone: 'fornecedores' },
    { rotulo: 'Agente de IA', rota: '/agente-ia', icone: 'agente' },
    { rotulo: 'Plano', rota: '/plano', icone: 'plano' },
  ];

  protected readonly nomeUsuario = this.perfilService.nome;

  protected readonly iniciais = computed(() => iniciaisDoNome(this.nomeUsuario()));

  protected readonly diasRestantes = computed(() =>
    diasParaOCasamento(this.casamentoService.casamento().data, hojeIso()),
  );
}

import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { DadosCasamentoService } from '../../core/casamento/dados-casamento.service';
import { DadosCasamento } from '../../core/models/dados-casamento.model';
import { FormDadosCasamento } from '../casamento/form-dados-casamento';
import { AvisosSecao } from './avisos.secao';
import { ContaSecao } from './conta.secao';
import { PerfilSecao } from './perfil.secao';
import { PlanoSecao } from './plano.secao';
import { SegurancaSecao } from './seguranca.secao';

type Secao = 'perfil' | 'casamento' | 'plano' | 'seguranca' | 'avisos' | 'conta';

// Configurações da conta e do casamento, em abas.
@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [FormDadosCasamento, PerfilSecao, PlanoSecao, SegurancaSecao, AvisosSecao, ContaSecao],
  templateUrl: './configuracoes.page.html',
})
export class ConfiguracoesPage {
  private readonly casamentoService = inject(DadosCasamentoService);

  protected readonly secoes: { valor: Secao; rotulo: string }[] = [
    { valor: 'perfil', rotulo: 'Perfil' },
    { valor: 'casamento', rotulo: 'Casamento' },
    { valor: 'plano', rotulo: 'Plano' },
    { valor: 'seguranca', rotulo: 'Segurança' },
    { valor: 'avisos', rotulo: 'Avisos' },
    { valor: 'conta', rotulo: 'Conta' },
  ];

  protected readonly secao = signal<Secao>('perfil');

  // ---------- Aba "Casamento" ----------
  protected readonly casamento = this.casamentoService.casamento;
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);

  protected salvarCasamento(dados: DadosCasamento): void {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.erro.set(null);
    this.sucesso.set(null);

    this.casamentoService
      .salvar(dados)
      .pipe(finalize(() => this.salvando.set(false)))
      .subscribe({
        next: () => this.sucesso.set('Dados do casamento atualizados.'),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected escolherSecao(evento: Event): void {
    this.secao.set((evento.target as HTMLSelectElement).value as Secao);
  }
}

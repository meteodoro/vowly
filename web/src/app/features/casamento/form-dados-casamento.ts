import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { DadosCasamento } from '../../core/models/dados-casamento.model';

const VALOR_MAXIMO = 999_999_999.99;

// Formulário dos dados do casamento, usado no modal da tela inicial e na tela de configurações.
@Component({
  selector: 'app-form-dados-casamento',
  standalone: true,
  templateUrl: './form-dados-casamento.html',
})
export class FormDadosCasamento implements OnInit {
  @Input({ required: true }) dados!: DadosCasamento;
  @Input() salvando = false;
  @Input() erro: string | null = null;
  /** Mostra o botão "Cancelar" (no modal). */
  @Input() permiteCancelar = false;
  /** Mostra os campos com o nome dos noivos (em Configurações). No modal eles seguem como estão. */
  @Input() mostrarNomes = false;
  @Output() salvar = new EventEmitter<DadosCasamento>();
  @Output() cancelar = new EventEmitter<void>();

  protected readonly nomeNoivo1 = signal('');
  protected readonly nomeNoivo2 = signal('');
  protected readonly data = signal('');
  protected readonly localNome = signal('');
  protected readonly cidade = signal('');
  protected readonly orcamento = signal('');
  protected readonly erroLocal = signal<string | null>(null);

  ngOnInit(): void {
    this.nomeNoivo1.set(this.dados.nomeNoivo1);
    this.nomeNoivo2.set(this.dados.nomeNoivo2);
    this.data.set(this.dados.data);
    this.localNome.set(this.dados.localNome);
    this.cidade.set(this.dados.cidade);
    this.orcamento.set(String(this.dados.orcamento));
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erroLocal.set(null);

    const orcamento = Number(this.orcamento());

    if (this.mostrarNomes && (!this.nomeNoivo1().trim() || !this.nomeNoivo2().trim())) {
      return this.erroLocal.set('Informe o nome dos dois noivos.');
    }
    if (!this.data()) return this.erroLocal.set('Informe a data do casamento.');
    if (!(orcamento > 0)) return this.erroLocal.set('Informe um orçamento maior que zero.');
    if (orcamento > VALOR_MAXIMO) return this.erroLocal.set('O orçamento informado é maior que o limite permitido.');

    this.salvar.emit({
      nomeNoivo1: this.nomeNoivo1().trim(),
      nomeNoivo2: this.nomeNoivo2().trim(),
      data: this.data(),
      localNome: this.localNome().trim(),
      cidade: this.cidade().trim(),
      orcamento: Math.round(orcamento * 100) / 100,
    });
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }
}

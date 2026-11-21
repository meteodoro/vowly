import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnInit,
  Output,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { formatarData, gerarParcelas } from '../../core/despesas/parcelas.util';
import { CATEGORIAS, NovaDespesa } from '../../core/models/despesa.model';
import { Fornecedor } from '../../core/models/fornecedor.model';
import { hojeIso, somarDias } from '../../core/parcelas/vencimentos.util';

const MAX_PARCELAS = 60;
const VALOR_MAXIMO = 999_999_999.99;
const DIAS_ATE_O_1_VENCIMENTO = 30;

// Confirma a escolha de um fornecedor e os dados da despesa que será criada com ela.
@Component({
  selector: 'app-contratar-fornecedor',
  standalone: true,
  templateUrl: './contratar-fornecedor.modal.html',
})
export class ContratarFornecedorModal implements OnInit, AfterViewInit {
  @Input({ required: true }) fornecedor!: Fornecedor;
  /** O fornecedor que será marcado como descartado. */
  @Input({ required: true }) descartado!: Fornecedor;
  @Input() salvando = false;
  @Input() erro: string | null = null;
  @Output() cancelar = new EventEmitter<void>();
  @Output() confirmar = new EventEmitter<NovaDespesa>();

  @ViewChild('campoDescricao') private campoDescricao?: ElementRef<HTMLInputElement>;

  protected readonly categorias = CATEGORIAS;

  protected readonly descricao = signal('');
  protected readonly categoria = signal('');
  protected readonly valorTotal = signal('');
  protected readonly numParcelas = signal('1');
  protected readonly primeiroVencimento = signal('');
  protected readonly erroLocal = signal<string | null>(null);

  /** Resumo das parcelas, atualizado enquanto a pessoa digita (null se os dados não bastam). */
  protected readonly resumoParcelas = computed<string | null>(() => {
    const total = Number(this.valorTotal());
    const quantidade = Number(this.numParcelas());
    const data = this.primeiroVencimento();

    if (!(total > 0) || !Number.isInteger(quantidade) || quantidade < 2 || quantidade > MAX_PARCELAS || !data) {
      return null;
    }
    const parcelas = gerarParcelas(total, quantidade, data);
    const [primeira, segunda] = parcelas;
    const valores =
      primeira.valor === segunda.valor
        ? `${quantidade}x de ${this.moeda(primeira.valor)}`
        : `1ª parcela de ${this.moeda(primeira.valor)} e ${quantidade - 1}x de ${this.moeda(segunda.valor)}`;

    return `${valores}, de ${formatarData(primeira.vencimento)} até ${formatarData(parcelas[parcelas.length - 1].vencimento)}.`;
  });

  ngOnInit(): void {
    const f = this.fornecedor;

    this.descricao.set(f.nome);
    // "Outros" existe só nos fornecedores; nas despesas essa categoria é "Itens gerais".
    this.categoria.set((CATEGORIAS as readonly string[]).includes(f.categoria) ? f.categoria : 'Itens gerais');
    this.valorTotal.set(f.valorOrcado === null ? '' : String(f.valorOrcado));
    this.primeiroVencimento.set(somarDias(hojeIso(), DIAS_ATE_O_1_VENCIMENTO));
  }

  ngAfterViewInit(): void {
    this.campoDescricao?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (!this.salvando) this.cancelar.emit();
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erroLocal.set(null);

    const valor = Number(this.valorTotal());
    const quantidade = Number(this.numParcelas());

    if (!this.descricao().trim()) return this.erroLocal.set('Informe a descrição da despesa.');
    if (!this.categoria()) return this.erroLocal.set('Escolha a categoria.');
    if (!(valor > 0)) return this.erroLocal.set('Informe um valor maior que zero.');
    if (valor > VALOR_MAXIMO) return this.erroLocal.set('O valor informado é maior que o limite permitido.');
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAX_PARCELAS) {
      return this.erroLocal.set(`Informe de 1 a ${MAX_PARCELAS} parcelas.`);
    }
    if (!this.primeiroVencimento()) return this.erroLocal.set('Informe a data de vencimento.');

    this.confirmar.emit({
      descricao: this.descricao().trim(),
      categoria: this.categoria(),
      valorTotal: Math.round(valor * 100) / 100,
      parcelas: quantidade,
      primeiroVencimento: this.primeiroVencimento(),
      status: quantidade === 1 ? 'a_pagar' : undefined,
    });
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }
}

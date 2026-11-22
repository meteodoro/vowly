import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, ViewChild, computed, inject, signal } from '@angular/core';
import { CategoriasService } from '../../core/categorias/categorias.service';
import { NovaDespesa, Despesa } from '../../core/models/despesa.model';
import { formatarData, gerarParcelas } from '../../core/despesas/parcelas.util';

const MAX_PARCELAS = 60;
const VALOR_MAXIMO = 999_999_999.99;

// Modal de cadastro de despesa, com pré-visualização das parcelas geradas.
@Component({
  selector: 'app-nova-despesa',
  standalone: true,
  templateUrl: './nova-despesa.modal.html',
})
export class NovaDespesaModal implements OnInit, AfterViewInit {
  /** Quando informada, o modal edita essa despesa em vez de criar uma nova. */
  @Input() despesa: Despesa | null = null;
  @Input() salvando = false;
  @Input() erro: string | null = null;
  @Output() cancelar = new EventEmitter<void>();
  @Output() salvar = new EventEmitter<NovaDespesa>();

  @ViewChild('campoDescricao') private campoDescricao?: ElementRef<HTMLInputElement>;

  /** Categorias vindas da API (a tela de despesas as carrega). */
  protected readonly categorias = inject(CategoriasService).lista;

  protected readonly descricao = signal('');
  /** Id da categoria escolhida, como texto (vazio = nenhuma). */
  protected readonly categoria = signal('');
  protected readonly valorTotal = signal('');
  protected readonly parcelar = signal(true);
  protected readonly numParcelas = signal('3');
  protected readonly primeiroVencimento = signal('');
  protected readonly erroLocal = signal<string | null>(null);
  protected readonly status = signal<'a_pagar' | 'paga'>('a_pagar');

  /** Parcelas que serão criadas, atualizadas enquanto a pessoa digita. */
  protected readonly parcelasGeradas = computed(() => {
    if (!this.parcelar()) return [];

    const total = Number(this.valorTotal());
    const quantidade = Number(this.numParcelas());
    const data = this.primeiroVencimento();

    if (!(total > 0) || !Number.isInteger(quantidade) || quantidade < 2 || quantidade > MAX_PARCELAS || !data) {
      return [];
    }
    return gerarParcelas(total, quantidade, data);
  });

  protected get editando(): boolean {
    return this.despesa !== null;
  }

  /** O status só é escolhido à mão em despesas à vista; nas parceladas ele segue as parcelas. */
  protected get statusEditavel(): boolean {
    return this.despesa ? this.despesa.parcelas === 1 : !this.parcelar();
  }

  /** A API não aceita mudar o valor de uma despesa parcelada. */
  protected get valorBloqueado(): boolean {
    return this.despesa !== null && this.despesa.parcelas > 1;
  }

  ngOnInit(): void {
    const despesa = this.despesa;
    if (!despesa) return;

    this.descricao.set(despesa.descricao);
    this.categoria.set(String(despesa.categoriaId));
    this.valorTotal.set(String(despesa.valor));
    this.parcelar.set(false); // o parcelamento não é alterado na edição
    this.primeiroVencimento.set(despesa.vencimento);
    this.status.set(despesa.status === 'paga' ? 'paga' : 'a_pagar'); // "atrasada" é só uma a pagar vencida
  }

  ngAfterViewInit(): void {
    this.campoDescricao?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.cancelar.emit();
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erroLocal.set(null);

    const valor = Number(this.valorTotal());
    const quantidade = this.despesa ? this.despesa.parcelas : this.parcelar() ? Number(this.numParcelas()) : 1;

    if (!this.descricao().trim()) return this.erroLocal.set('Informe a descrição.');
    if (!this.categoria()) return this.erroLocal.set('Escolha a categoria.');
    if (!(valor > 0)) return this.erroLocal.set('Informe um valor maior que zero.');
    if (valor > VALOR_MAXIMO) return this.erroLocal.set('O valor informado é maior que o limite permitido.');
    if (this.parcelar() && (!Number.isInteger(quantidade) || quantidade < 2 || quantidade > MAX_PARCELAS)) {
      return this.erroLocal.set(`Informe de 2 a ${MAX_PARCELAS} parcelas.`);
    }
    if (!this.primeiroVencimento()) return this.erroLocal.set('Informe a data de vencimento.');

    this.salvar.emit({
      descricao: this.descricao().trim(),
      categoriaId: Number(this.categoria()),
      valorTotal: valor,
      parcelas: quantidade,
      primeiroVencimento: this.primeiroVencimento(),
      status: this.statusEditavel ? this.status() : undefined,
    });
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }

  protected data(iso: string): string {
    return formatarData(iso);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }
}

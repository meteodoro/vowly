import { Component, EventEmitter, HostListener, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { mensagemDeErro } from '../../core/api/erros.util';
import { formatarData } from '../../core/despesas/parcelas.util';
import { Despesa, StatusDespesa } from '../../core/models/despesa.model';
import { Parcela } from '../../core/models/parcela.model';
import { ParcelasService } from '../../core/parcelas/parcelas.service';
import { StatusParcela, hojeIso, statusDaParcela } from '../../core/parcelas/vencimentos.util';

const ROTULOS_DESPESA: Record<StatusDespesa, string> = {
  paga: 'Paga',
  a_pagar: 'A pagar',
  em_pagamento: 'Em pagamento',
  atrasada: 'Atrasada',
};

const CLASSES_DESPESA: Record<StatusDespesa, string> = {
  paga: 'bg-[#A7B88F]/30 text-[#5F7048]',
  a_pagar: 'bg-[#D98F86]/20 text-[#A8564C]',
  em_pagamento: 'bg-[#E6C579]/35 text-[#8A6A1E]',
  atrasada: 'bg-[#D98F86]/40 text-[#8F3A30]',
};

const ROTULOS_PARCELA: Record<StatusParcela, string> = {
  paga: 'Paga',
  atrasada: 'Atrasada',
  a_vencer: 'A vencer',
  pendente: 'Pendente',
};

const CLASSES_PARCELA: Record<StatusParcela, string> = {
  paga: 'bg-[#A7B88F]/30 text-[#5F7048]',
  atrasada: 'bg-[#D98F86]/40 text-[#8F3A30]',
  a_vencer: 'bg-[#E6C579]/35 text-[#8A6A1E]',
  pendente: 'bg-bege/50 text-carvao/80',
};

// Visão geral de uma despesa: quanto já foi pago e todas as parcelas, de todos os meses.
@Component({
  selector: 'app-detalhes-despesa',
  standalone: true,
  templateUrl: './detalhes-despesa.modal.html',
})
export class DetalhesDespesaModal implements OnInit {
  @Input({ required: true }) despesa!: Despesa;
  @Output() fechar = new EventEmitter<void>();
  @Output() editar = new EventEmitter<void>();
  @Output() excluir = new EventEmitter<void>();
  /** Avisa a tela de despesas que uma parcela foi paga ou desfeita (o status da despesa pode ter mudado). */
  @Output() pagamentoAlterado = new EventEmitter<void>();

  private readonly parcelasService = inject(ParcelasService);

  protected readonly hoje = hojeIso();
  protected readonly parcelas = signal<Parcela[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly processando = signal<number | null>(null);

  protected readonly resumo = computed(() => {
    const lista = this.parcelas();
    const arredondar = (valor: number) => Math.round(valor * 100) / 100;
    const total = arredondar(lista.reduce((soma, p) => soma + p.valor, 0));
    const pago = arredondar(lista.filter((p) => p.paga).reduce((soma, p) => soma + p.valor, 0));
    const pagas = lista.filter((p) => p.paga).length;

    return {
      total,
      pago,
      restante: arredondar(total - pago),
      pagas,
      quantidade: lista.length,
      percentual: total > 0 ? Math.round((pago / total) * 100) : 0,
    };
  });

  ngOnInit(): void {
    this.parcelasService
      .listarDaDespesa(this.despesa)
      .pipe(finalize(() => this.carregando.set(false)))
      .subscribe({
        next: (lista) => this.parcelas.set(lista),
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.fechar.emit();
  }

  protected alterarPagamento(parcela: Parcela, paga: boolean): void {
    if (this.processando() !== null) return;
    this.processando.set(parcela.id);
    this.erro.set(null);

    this.parcelasService
      .definirPagamento(parcela.id, paga)
      .pipe(finalize(() => this.processando.set(null)))
      .subscribe({
        next: (atualizada) => {
          this.parcelas.update((lista) =>
            lista.map((p) => (p.id === atualizada.id ? { ...p, paga: atualizada.paga } : p)),
          );
          this.pagamentoAlterado.emit();
        },
        error: (erro: unknown) => this.erro.set(mensagemDeErro(erro)),
      });
  }

  protected status(parcela: Parcela): StatusParcela {
    return statusDaParcela(parcela, this.hoje);
  }

  protected rotuloParcela(parcela: Parcela): string {
    return ROTULOS_PARCELA[this.status(parcela)];
  }

  protected classeParcela(parcela: Parcela): string {
    return CLASSES_PARCELA[this.status(parcela)];
  }

  protected textoVencimento(parcela: Parcela): string {
    const data = formatarData(parcela.vencimento);
    switch (this.status(parcela)) {
      case 'paga':
        return `Vencimento em ${data}`;
      case 'atrasada':
        return `Venceu em ${data}`;
      default:
        return parcela.vencimento === this.hoje ? 'Vence hoje' : `Vence em ${data}`;
    }
  }

  protected rotuloDespesa(): string {
    return ROTULOS_DESPESA[this.despesa.status];
  }

  protected classeDespesa(): string {
    return CLASSES_DESPESA[this.despesa.status];
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }
}

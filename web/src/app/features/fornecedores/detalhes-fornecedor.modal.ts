import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { linkWhatsapp } from '../../core/fornecedores/fornecedores.util';
import { Fornecedor, StatusFornecedor } from '../../core/models/fornecedor.model';
import { DocumentosFornecedor } from './documentos-fornecedor';

const ROTULO_STATUS: Record<StatusFornecedor, string> = {
  cotando: 'Cotando',
  contratado: 'Contratado',
  descartado: 'Descartado',
};

const CLASSE_STATUS: Record<StatusFornecedor, string> = {
  cotando: 'bg-[#E6C579]/40 text-[#8A6A1E]',
  contratado: 'bg-[#A7B88F]/30 text-[#4F6038]',
  descartado: 'bg-bege/50 text-carvao/70',
};

// Mostra todas as informações de um fornecedor e permite contratá-lo direto (sem comparar com outro).
@Component({
  selector: 'app-detalhes-fornecedor',
  standalone: true,
  imports: [DocumentosFornecedor],
  templateUrl: './detalhes-fornecedor.modal.html',
})
export class DetalhesFornecedorModal {
  @Input({ required: true }) fornecedor!: Fornecedor;
  /** Verdadeiro enquanto outro modal está aberto por cima (o Esc não deve fechar este). */
  @Input() bloqueado = false;
  @Output() fechar = new EventEmitter<void>();
  @Output() editar = new EventEmitter<void>();
  @Output() contratar = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (!this.bloqueado) this.fechar.emit();
  }

  protected rotuloStatus(): string {
    return ROTULO_STATUS[this.fornecedor.status];
  }

  protected classeStatus(): string {
    return CLASSE_STATUS[this.fornecedor.status];
  }

  protected whatsapp(telefone: string | null): string | null {
    return linkWhatsapp(telefone);
  }

  protected moeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }
}

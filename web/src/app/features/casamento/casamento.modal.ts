import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { DadosCasamento } from '../../core/models/dados-casamento.model';
import { FormDadosCasamento } from './form-dados-casamento';

// Modal "Seu casamento": edita data, local e orçamento sem sair da tela inicial.
@Component({
  selector: 'app-casamento-modal',
  standalone: true,
  imports: [FormDadosCasamento],
  templateUrl: './casamento.modal.html',
})
export class CasamentoModal {
  @Input({ required: true }) dados!: DadosCasamento;
  @Input() salvando = false;
  @Input() erro: string | null = null;
  @Output() cancelar = new EventEmitter<void>();
  @Output() salvar = new EventEmitter<DadosCasamento>();

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (!this.salvando) this.cancelar.emit();
  }
}

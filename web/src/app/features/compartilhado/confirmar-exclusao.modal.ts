import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';

// Confirmação genérica de exclusão (despesa agora; serve também para compromisso, fornecedor etc.).
@Component({
  selector: 'app-confirmar-exclusao',
  standalone: true,
  templateUrl: './confirmar-exclusao.modal.html',
})
export class ConfirmarExclusaoModal implements AfterViewInit {
  @Input() titulo = 'Excluir item?';
  @Input() mensagem = 'Essa ação não pode ser desfeita.';
  @Input() excluindo = false;
  @Input() erro: string | null = null;
  @Output() confirmar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();

  // O foco começa em "Cancelar": o caminho seguro.
  @ViewChild('botaoCancelar') private botaoCancelar?: ElementRef<HTMLButtonElement>;

  ngAfterViewInit(): void {
    this.botaoCancelar?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (!this.excluindo) this.cancelar.emit();
  }
}

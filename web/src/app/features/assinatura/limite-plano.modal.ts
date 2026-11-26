import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';

// Aviso exibido quando o plano gratuito atinge o limite de despesas.
@Component({
  selector: 'app-limite-plano',
  standalone: true,
  templateUrl: './limite-plano.modal.html',
})
export class LimitePlanoModal implements AfterViewInit {
  @Output() conhecer = new EventEmitter<void>();
  @Output() fechar = new EventEmitter<void>();
  @Input() limite: number | null = null;

  @ViewChild('botaoConhecer') private botaoConhecer?: ElementRef<HTMLButtonElement>;

  ngAfterViewInit(): void {
    this.botaoConhecer?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    this.fechar.emit();
  }
}

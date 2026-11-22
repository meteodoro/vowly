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
  signal,
} from '@angular/core';
import {
  Compromisso,
  DadosCompromisso,
  TIPOS_COMPROMISSO,
  TIPO_PADRAO,
} from '../../core/models/compromisso.model';
import { ConfirmarExclusaoModal } from '../compartilhado/confirmar-exclusao.modal';

// Modal para criar, editar e excluir um compromisso.
@Component({
  selector: 'app-compromisso-modal',
  standalone: true,
  imports: [ConfirmarExclusaoModal],
  templateUrl: './compromisso.modal.html',
})
export class CompromissoModal implements OnInit, AfterViewInit {
  /** Quando informado, o modal edita esse compromisso em vez de criar um novo. */
  @Input() compromisso: Compromisso | null = null;
  /** Data (aaaa-mm-dd) já preenchida ao criar um compromisso novo. */
  @Input() dataInicial = '';
  @Input() salvando = false;
  @Input() erro: string | null = null;
  @Output() cancelar = new EventEmitter<void>();
  @Output() salvar = new EventEmitter<DadosCompromisso>();
  @Output() excluir = new EventEmitter<void>();

  @ViewChild('campoTitulo') private campoTitulo?: ElementRef<HTMLInputElement>;

  /** Tipos do select. Se o compromisso tem um tipo fora da lista, ele entra na lista para não se perder. */
  protected readonly tipos: string[] = [...TIPOS_COMPROMISSO];

  protected readonly titulo = signal('');
  protected readonly tipo = signal<string>(TIPO_PADRAO);
  protected readonly data = signal('');
  protected readonly hora = signal('');
  protected readonly local = signal('');
  protected readonly observacoes = signal('');
  protected readonly erroLocal = signal<string | null>(null);
  protected readonly confirmandoExclusao = signal(false);

  protected get editando(): boolean {
    return this.compromisso !== null;
  }

  ngOnInit(): void {
    const compromisso = this.compromisso;

    if (compromisso) {
      if (compromisso.tipo && !this.tipos.includes(compromisso.tipo)) this.tipos.push(compromisso.tipo);

      this.titulo.set(compromisso.titulo);
      this.tipo.set(compromisso.tipo || TIPO_PADRAO);
      this.data.set(compromisso.data);
      this.hora.set(compromisso.hora ?? '');
      this.local.set(compromisso.local ?? '');
      this.observacoes.set(compromisso.observacoes ?? '');
    } else {
      this.data.set(this.dataInicial);
    }
  }

  ngAfterViewInit(): void {
    this.campoTitulo?.nativeElement.focus();
  }

  // Com a confirmação de exclusão aberta, o Esc fecha só ela (e não o formulário).
  @HostListener('document:keydown.escape')
  protected aoApertarEsc(): void {
    if (this.confirmandoExclusao()) return;
    this.cancelar.emit();
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erroLocal.set(null);

    if (!this.titulo().trim()) return this.erroLocal.set('Informe o título do compromisso.');
    if (!this.data()) return this.erroLocal.set('Informe a data do compromisso.');

    this.salvar.emit({
      titulo: this.titulo().trim(),
      tipo: this.tipo(),
      data: this.data(),
      hora: this.hora() || null,
      local: this.local().trim() || null,
      observacoes: this.observacoes().trim() || null,
    });
  }

  /** "Excluir" abre a confirmação; só "Excluir" lá dentro dispara a exclusão de verdade. */
  protected pedirExclusao(): void {
    this.confirmandoExclusao.set(true);
  }

  protected cancelarExclusao(): void {
    if (this.salvando) return;
    this.confirmandoExclusao.set(false);
  }

  protected confirmarExclusao(): void {
    this.excluir.emit();
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }
}

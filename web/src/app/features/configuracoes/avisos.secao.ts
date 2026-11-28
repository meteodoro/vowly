import { Component, inject } from '@angular/core';
import { PreferenciasAvisos, PreferenciasService } from '../../core/perfil/preferencias.service';

interface OpcaoAviso {
  chave: keyof PreferenciasAvisos;
  titulo: string;
  descricao: string;
}

// Aba "Avisos": o que aparece na campainha da tela inicial.
@Component({
  selector: 'app-avisos-secao',
  standalone: true,
  templateUrl: './avisos.secao.html',
})
export class AvisosSecao {
  private readonly preferencias = inject(PreferenciasService);

  protected readonly avisos = this.preferencias.avisos;
  protected readonly erro = this.preferencias.erro;

  protected readonly opcoes: OpcaoAviso[] = [
    { chave: 'parcelas', titulo: 'Parcelas', descricao: 'Parcelas atrasadas e que vencem nos próximos 7 dias.' },
    { chave: 'compromissos', titulo: 'Compromissos', descricao: 'Reuniões, provas e visitas dos próximos 7 dias.' },
    { chave: 'tarefas', titulo: 'Tarefas do checklist', descricao: 'Tarefas atrasadas e com prazo nos próximos 7 dias (Premium).' },
  ];

  protected alternar(chave: keyof PreferenciasAvisos): void {
    this.preferencias.definirAviso(chave, !this.avisos()[chave]);
  }
}

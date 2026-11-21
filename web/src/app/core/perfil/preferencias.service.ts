import { Injectable, signal } from '@angular/core';

export interface PreferenciasAvisos {
  parcelas: boolean;
  compromissos: boolean;
  tarefas: boolean;
}

const CHAVE = 'vowly.preferencias.avisos';
const PADRAO: PreferenciasAvisos = { parcelas: true, compromissos: true, tarefas: true };

function ler(): PreferenciasAvisos {
  try {
    const salvo = localStorage.getItem(CHAVE);
    return salvo ? { ...PADRAO, ...(JSON.parse(salvo) as Partial<PreferenciasAvisos>) } : { ...PADRAO };
  } catch {
    return { ...PADRAO }; // sem acesso ao armazenamento do navegador: usa o padrão
  }
}

// Quais avisos aparecem na campainha. Fica guardado neste navegador.
// TODO: se as preferências precisarem acompanhar a pessoa entre aparelhos, guardar na API (GET/PUT /preferencias).
@Injectable({ providedIn: 'root' })
export class PreferenciasService {
  private readonly dados = signal<PreferenciasAvisos>(ler());

  readonly avisos = this.dados.asReadonly();

  definirAviso(tipo: keyof PreferenciasAvisos, ligado: boolean): void {
    this.dados.update((atual) => ({ ...atual, [tipo]: ligado }));
    try {
      localStorage.setItem(CHAVE, JSON.stringify(this.dados()));
    } catch {
      // sem acesso ao armazenamento: a preferência vale só até recarregar a página
    }
  }
}

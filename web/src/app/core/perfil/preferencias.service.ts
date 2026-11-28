import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API } from '../api/api.config';
import { mensagemDeErro } from '../api/erros.util';
import { PreferenciasAvisosApi } from '../api/perfil-api.model';
import { AuthService } from '../auth/auth.service';

export type PreferenciasAvisos = PreferenciasAvisosApi;

const PADRAO: PreferenciasAvisos = { parcelas: true, compromissos: true, tarefas: true };

// Quais avisos aparecem na campainha. Ficam guardados na API (por usuário), em GET/PUT /preferencias.
// Até a resposta chegar (e se ela falhar), vale o padrão: tudo ligado.
@Injectable({ providedIn: 'root' })
export class PreferenciasService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly dados = signal<PreferenciasAvisos>({ ...PADRAO });
  /** Sessão (token) para a qual as preferências já foram carregadas; evita uma chamada por tela. */
  private carregadoPara: string | null = null;

  readonly avisos = this.dados.asReadonly();
  readonly erro = signal<string | null>(null);

  /** Carrega da API uma vez por sessão. Quem entra com outra conta no mesmo navegador recarrega. */
  garantirCarregadas(): void {
    const token = this.auth.sessao()?.token ?? null;
    if (!token || token === this.carregadoPara) return;

    this.carregadoPara = token;
    this.dados.set({ ...PADRAO });

    this.http.get<PreferenciasAvisosApi>(`${API}/preferencias`).subscribe({
      next: (preferencias) => this.dados.set(preferencias),
      error: () => {
        this.carregadoPara = null; // tenta de novo na próxima tela
      },
    });
  }

  /** Aplica na hora e grava na API; se a gravação falhar, volta ao valor anterior. */
  definirAviso(tipo: keyof PreferenciasAvisos, ligado: boolean): void {
    const anterior = this.dados()[tipo];
    this.erro.set(null);
    this.dados.update((atual) => ({ ...atual, [tipo]: ligado }));

    this.http.put<PreferenciasAvisosApi>(`${API}/preferencias`, this.dados()).subscribe({
      error: (erro: unknown) => {
        this.dados.update((atual) => ({ ...atual, [tipo]: anterior }));
        this.erro.set(mensagemDeErro(erro));
      },
    });
  }
}

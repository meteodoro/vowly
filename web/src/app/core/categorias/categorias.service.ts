import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { API } from '../api/api.config';
import { Categoria } from '../models/categoria.model';

// Categorias do casamento, vindas da API (GET /api/categorias).
@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);

  readonly lista = signal<Categoria[]>([]);

  /** Recarrega sempre: evita mostrar categorias de outra conta depois de sair e entrar de novo. */
  carregar(): void {
    this.lista.set([]);
    this.http.get<Categoria[]>(`${API}/categorias`).subscribe({
      next: (categorias) => this.lista.set(categorias),
      error: () => this.lista.set([]),
    });
  }
}

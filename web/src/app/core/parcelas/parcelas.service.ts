import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { Parcela } from '../models/parcela.model';
import { hojeIso, somarDias } from './vencimentos.util';

// Dados de exemplo, com datas relativas a hoje para sempre aparecerem parcelas
// atrasadas, a vencer e pendentes. TODO: trocar pelas chamadas HttpClient quando a API
// estiver pronta (GET /parcelas e PATCH /parcelas/{id}/pagamento).
const hoje = hojeIso();
const em = (dias: number): string => somarDias(hoje, dias);

const EXEMPLOS: Parcela[] = [
  { id: 1, despesaId: 1, descricao: 'Buffet', categoria: 'Buffet', numero: 1, totalParcelas: 6, valor: 3000, vencimento: em(-40), paga: true },
  { id: 2, despesaId: 1, descricao: 'Buffet', categoria: 'Buffet', numero: 2, totalParcelas: 6, valor: 3000, vencimento: em(-9), paga: false },
  { id: 3, despesaId: 1, descricao: 'Buffet', categoria: 'Buffet', numero: 3, totalParcelas: 6, valor: 3000, vencimento: em(24), paga: false },
  { id: 4, despesaId: 2, descricao: 'Decoração', categoria: 'Decoração', numero: 1, totalParcelas: 5, valor: 1500, vencimento: em(-4), paga: false },
  { id: 5, despesaId: 2, descricao: 'Decoração', categoria: 'Decoração', numero: 2, totalParcelas: 5, valor: 1500, vencimento: em(26), paga: false },
  { id: 6, despesaId: 3, descricao: 'Fotografia e vídeo', categoria: 'Fotografia', numero: 1, totalParcelas: 3, valor: 2000, vencimento: em(2), paga: false },
  { id: 7, despesaId: 3, descricao: 'Fotografia e vídeo', categoria: 'Fotografia', numero: 2, totalParcelas: 3, valor: 2000, vencimento: em(32), paga: false },
  { id: 8, despesaId: 6, descricao: 'Lembrancinhas', categoria: 'Itens gerais', numero: 1, totalParcelas: 2, valor: 600, vencimento: em(6), paga: false },
  { id: 9, despesaId: 6, descricao: 'Lembrancinhas', categoria: 'Itens gerais', numero: 2, totalParcelas: 2, valor: 600, vencimento: em(36), paga: false },
  { id: 10, despesaId: 7, descricao: 'Música e DJ', categoria: 'Música', numero: 1, totalParcelas: 2, valor: 1750, vencimento: em(11), paga: false },
  { id: 11, despesaId: 12, descricao: 'Assessoria do casamento', categoria: 'Assessoria', numero: 1, totalParcelas: 5, valor: 1000, vencimento: em(-18), paga: true },
  { id: 12, despesaId: 12, descricao: 'Assessoria do casamento', categoria: 'Assessoria', numero: 2, totalParcelas: 5, valor: 1000, vencimento: em(13), paga: false },
];

@Injectable({ providedIn: 'root' })
export class ParcelasService {
  private readonly banco: Parcela[] = EXEMPLOS.map((parcela) => ({ ...parcela }));

  listar(): Observable<Parcela[]> {
    return of(this.banco.map((parcela) => ({ ...parcela })));
  }

  /**
   * Marca ou desmarca uma parcela como paga.
   * A API também deve atualizar o status da despesa: todas pagas = paga, algumas = em pagamento.
   */
  definirPagamento(id: number, paga: boolean): Observable<Parcela> {
    const parcela = this.banco.find((p) => p.id === id);
    if (!parcela) return throwError(() => new Error('Parcela não encontrada.'));

    parcela.paga = paga;
    return of({ ...parcela });
  }

  removerDaDespesa(despesaId: number): void {
    for (let i = this.banco.length - 1; i >= 0; i--) {
      if (this.banco[i].despesaId === despesaId) this.banco.splice(i, 1);
    }
  }
}

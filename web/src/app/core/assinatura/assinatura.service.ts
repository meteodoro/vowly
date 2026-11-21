import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Assinatura, IdPlano } from '../models/assinatura.model';

/** Limite de despesas do plano gratuito. Baixe este valor para ver o aviso de limite na tela de despesas. */
export const LIMITE_GRATUITO = 20;

// Dados de exemplo. TODO: trocar pelas chamadas HttpClient quando a API estiver pronta
// (GET /assinatura e o início do pagamento do upgrade).
const DESPESAS_EXEMPLO = 12;

@Injectable({ providedIn: 'root' })
export class AssinaturaService {
  private plano: IdPlano = 'gratuito';

  obter(): Observable<Assinatura> {
    return of(this.montar());
  }

  /**
   * Em produção, o upgrade leva para o pagamento (checkout) e o plano só muda
   * depois que o pagamento é confirmado. Aqui ele muda na hora, só para testar a tela.
   */
  fazerUpgrade(): Observable<Assinatura> {
    this.plano = 'premium';
    return of(this.montar());
  }

  private montar(): Assinatura {
    return this.plano === 'premium'
      ? { plano: 'premium', limiteDespesas: null, despesasUsadas: DESPESAS_EXEMPLO }
      : { plano: 'gratuito', limiteDespesas: LIMITE_GRATUITO, despesasUsadas: DESPESAS_EXEMPLO };
  }
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API } from '../api/api.config';
import { AssinaturaApi, SituacaoPlanoApi } from '../api/assinatura-api.model';
import { Assinatura, SituacaoPlano } from '../models/assinatura.model';

/** Limite padrão do plano gratuito. Só é usado como reserva: o valor real vem da API (GET /assinatura). */
export const LIMITE_GRATUITO = 20;

const SITUACAO_DO_FRONT: Record<SituacaoPlanoApi, SituacaoPlano> = {
  Gratuito: 'gratuito',
  PremiumAtivo: 'premium_ativo',
  PremiumCancelado: 'premium_cancelado',
  PremiumVencido: 'premium_vencido',
};

/** A API guarda em UTC e considera o horário de Brasília (UTC-3): devolve a data (aaaa-mm-dd) de Brasília. */
function dataDeBrasilia(utc: string | null): string | null {
  if (!utc) return null;
  const texto = /[zZ]|[+-]\d{2}:\d{2}$/.test(utc) ? utc : `${utc}Z`;
  return new Date(new Date(texto).getTime() - 3 * 3_600_000).toISOString().slice(0, 10);
}

function paraAssinatura(r: AssinaturaApi): Assinatura {
  return {
    // Premium vencido volta a ser gratuito; cancelado continua Premium até o fim do período pago
    plano: r.premiumVigente ? 'premium' : 'gratuito',
    limiteDespesas: r.limiteDespesas,
    despesasUsadas: r.despesasCadastradas,
    situacao: SITUACAO_DO_FRONT[r.situacao],
    validoAte: dataDeBrasilia(r.dataFim),
    precoPremium: r.precoPremium,
  };
}

@Injectable({ providedIn: 'root' })
export class AssinaturaService {
  private readonly http = inject(HttpClient);

  obter(): Observable<Assinatura> {
    return this.http.get<AssinaturaApi>(`${API}/assinatura`).pipe(map(paraAssinatura));
  }

  /**
   * POST /assinatura/assinar. A cobrança é simulada (TCC): nenhum pagamento real é processado.
   * Também reativa uma assinatura cancelada que ainda está dentro do período pago, sem nova cobrança.
   */
  fazerUpgrade(): Observable<Assinatura> {
    return this.http.post<AssinaturaApi>(`${API}/assinatura/assinar`, {}).pipe(map(paraAssinatura));
  }

  /** POST /assinatura/cancelar. O Premium continua valendo até o fim do período já pago. */
  cancelar(): Observable<Assinatura> {
    return this.http.post<AssinaturaApi>(`${API}/assinatura/cancelar`, {}).pipe(map(paraAssinatura));
  }
}

import { Observable, map, switchMap, throwError } from 'rxjs';
import { AssinaturaService } from './assinatura.service';

/**
 * Só executa a operação se o plano for Premium; senão falha como a API deve falhar (403).
 * Serve para os mocks. Na API de verdade, essa checagem é do servidor.
 */
export function exigirPremium<T>(
  assinaturaService: AssinaturaService,
  recurso: string,
  operacao: () => Observable<T>,
): Observable<T> {
  return assinaturaService.obter().pipe(
    map((assinatura) => assinatura.plano === 'premium'),
    switchMap((premium) =>
      premium ? operacao() : throwError(() => new Error(`${recurso} é um recurso do plano Premium.`)),
    ),
  );
}

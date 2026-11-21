import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { CasamentoService } from './casamento.service';

// Casal sem casamento cadastrado vai para o onboarding
export const casamentoGuard: CanActivateFn = () => {
  const casamentos = inject(CasamentoService);
  const router = inject(Router);

  return casamentos.obter().pipe(
    map((casamento) => (casamento ? true : router.createUrlTree(['/boas-vindas']))),
    // Falha de rede ou 5xx: deixa entrar, as telas mostram o erro por conta própria
    catchError(() => of(true)),
  );
};

// Onboarding só para quem ainda não tem casamento (evita criar duas vezes)
export const semCasamentoGuard: CanActivateFn = () => {
  const casamentos = inject(CasamentoService);
  const router = inject(Router);

  return casamentos.obter().pipe(
    map((casamento) => (casamento ? router.createUrlTree(['/resumo']) : true)),
    catchError(() => of(true)),
  );
};

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, defaultIfEmpty, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const login = router.createUrlTree(['/login'], { queryParams: { retorno: state.url } });
  if (!authService.estaAutenticado()) return login;
  return authService.validarSessao().pipe(
    map(() => true),
    catchError(() => of(login)),
    defaultIfEmpty(login)
  );
};

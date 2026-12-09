import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Perfil } from '../models/usuario.model';
import { AuthService } from '../services/auth.service';
import { catchError, defaultIfEmpty, map, of } from 'rxjs';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const perfis = (route.data['perfis'] ?? []) as Perfil[];
  return authService.validarSessao().pipe(
    map((usuario) => perfis.some((perfil) => usuario.perfis.includes(perfil))
      ? true
      : router.createUrlTree([authService.obterRotaInicial(usuario.perfis)])),
    catchError(() => of(router.createUrlTree(['/login']))),
    defaultIfEmpty(router.createUrlTree(['/login']))
  );
};

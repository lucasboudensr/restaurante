import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

function urlDaApi(url: string): { api: boolean; login: boolean } {
  try {
    const origemBase = globalThis.location?.origin ?? 'http://localhost';
    const base = new URL(environment.apiUrl, origemBase);
    const requisicao = new URL(url, origemBase);
    const caminhoBase = base.pathname.replace(/\/+$/, '');
    const caminhoRequisicao = requisicao.pathname.replace(/\/+$/, '');
    const mesmaOrigem = requisicao.origin === base.origin;
    const api = mesmaOrigem
      && (caminhoRequisicao === caminhoBase || caminhoRequisicao.startsWith(`${caminhoBase}/`));
    return { api, login: api && caminhoRequisicao === `${caminhoBase}/auth/login` };
  } catch {
    return { api: false, login: false };
  }
}

export const authInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const authService = inject(AuthService);
  const token = authService.obterToken();
  const router = inject(Router);
  const url = urlDaApi(requisicao.url);
  const requisicaoAutenticada = token && url.api
    ? requisicao.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : requisicao;

  return proximo(requisicaoAutenticada).pipe(
    catchError((erro: { status?: number }) => {
      if (erro.status === 401 && url.api && !url.login && token === authService.obterToken()) {
        authService.logout();
        void router.navigate(['/login']);
      }
      return throwError(() => erro);
    })
  );
};

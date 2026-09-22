import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest } from '../models/login-request.model';
import { LoginResponse } from '../models/login-response.model';
import { Perfil, Usuario } from '../models/usuario.model';

interface JwtPayload { sub?: string; roles?: string[]; exp?: number; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'restaurant_auth_token';
  private tokenEmMemoria: string | null = null;
  private usuarioValidado: Usuario | null = null;

  constructor(private readonly http: HttpClient) {}

  login(credenciais: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, credenciais)
      .pipe(tap(({ token }) => this.armazenarToken(token)));
  }

  logout(): void {
    this.tokenEmMemoria = null;
    this.usuarioValidado = null;
    try {
      sessionStorage.removeItem(this.tokenKey);
    } catch {
      // A sessão pode estar indisponível em navegadores com armazenamento bloqueado.
    }
  }

  obterToken(): string | null {
    if (this.tokenEmMemoria) return this.tokenEmMemoria;
    try {
      this.tokenEmMemoria = sessionStorage.getItem(this.tokenKey);
    } catch {
      this.tokenEmMemoria = null;
    }
    return this.tokenEmMemoria;
  }

  validarSessao(): Observable<Usuario> {
    const token = this.obterToken();
    return this.http.get<Usuario>(environment.apiUrl + '/auth/me').pipe(tap(usuario => {
      // Uma resposta antiga não pode substituir a sessão de um novo login.
      if (token === this.obterToken()) this.usuarioValidado = usuario;
    }));
  }

  estaAutenticado(): boolean {
    const payload = this.obterPayload();
    const expiracao = payload?.exp;
    const autenticado = !!payload?.sub
      && Array.isArray(payload.roles)
      && Number.isFinite(expiracao)
      && (expiracao as number) * 1000 > Date.now();
    if (!autenticado) this.logout();
    return autenticado;
  }

  possuiPerfil(perfisPermitidos: readonly Perfil[]): boolean {
    const perfis = this.obterUsuario()?.perfis ?? [];
    return perfisPermitidos.some((perfil) => perfis.includes(perfil));
  }

  obterUsuario(): Usuario | null {
    if (this.usuarioValidado) return this.usuarioValidado;
    const payload = this.obterPayload();
    if (!payload?.sub || !Array.isArray(payload.roles)) return null;
    return { email: payload.sub, perfis: payload.roles.filter(this.perfilConhecido) };
  }

  obterRotaInicial(perfisInformados?: readonly Perfil[]): string {
    const perfis = perfisInformados ?? this.obterUsuario()?.perfis ?? [];
    if (perfis.some((perfil) => ['ROLE_ADMIN', 'ROLE_GERENTE'].includes(perfil))) return '/dashboard';
    if (perfis.includes('ROLE_CAIXA')) return '/caixa';
    if (perfis.includes('ROLE_BALANCA')) return '/balanca';
    return '/login';
  }

  private obterPayload(): JwtPayload | null {
    const token = this.obterToken();
    if (!token) return null;
    try {
      const partes = token.split('.');
      if (partes.length !== 3 || partes.some(parte => parte.length === 0)) return null;
      const segmento = partes[1];
      if (!segmento) return null;
      const base64 = segmento.replace(/-/g, '+').replace(/_/g, '/');
      const preenchido = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
      const bytes = Uint8Array.from(atob(preenchido), (caractere) => caractere.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload;
      return payload && typeof payload === 'object' ? payload : null;
    } catch {
      return null;
    }
  }

  private armazenarToken(token: string): void {
    this.tokenEmMemoria = token;
    this.usuarioValidado = null;
    try {
      sessionStorage.setItem(this.tokenKey, token);
    } catch {
      // O token continua disponível apenas em memória durante esta página.
    }
  }

  private readonly perfilConhecido = (perfil: string): perfil is Perfil =>
    ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'].includes(perfil);
}

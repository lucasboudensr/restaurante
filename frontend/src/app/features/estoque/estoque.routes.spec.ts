import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { administracaoRoutes } from '../administracao/administracao.routes';
import { AuthService } from '../../core/services/auth.service';
import { EstoqueService } from '../../core/services/estoque.service';
@Component({ template: 'Destino' }) class DestinoComponent {}

describe('Acesso à tela de estoque', () => {
 const auth = { estaAutenticado: vi.fn(), validarSessao: vi.fn(), obterRotaInicial: vi.fn(), possuiPerfil: vi.fn() };
 const api = { listar: vi.fn() };
 beforeEach(() => {
  vi.resetAllMocks(); auth.estaAutenticado.mockReturnValue(true); auth.obterRotaInicial.mockReturnValue('/dashboard');
  auth.possuiPerfil.mockReturnValue(true);
  auth.validarSessao.mockReturnValue(of({ perfis: ['ROLE_ADMIN'] }));
  api.listar.mockReturnValue(of({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0 }));
  TestBed.configureTestingModule({ providers: [
   provideRouter([{ path: 'admin', children: administracaoRoutes }, { path: 'dashboard', component: DestinoComponent }, { path: 'login', component: DestinoComponent }]),
   { provide: AuthService, useValue: auth }, { provide: EstoqueService, useValue: api }
  ] });
 });
 it.each(['ROLE_ADMIN', 'ROLE_GERENTE'])('permite %s e mostra navegação de estoque', async perfil => {
  auth.validarSessao.mockReturnValue(of({ perfis: [perfil] }));
  const harness = await RouterTestingHarness.create('/admin/estoque');
  expect(TestBed.inject(Router).url).toBe('/admin/estoque');
  expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Controle de estoque');
  expect(harness.routeNativeElement?.querySelector('a[href="/admin/estoque"]')).not.toBeNull();
 });
 it.each(['ROLE_CAIXA', 'ROLE_BALANCA'])('nega %s antes de consultar API', async perfil => {
  auth.validarSessao.mockReturnValue(of({ perfis: [perfil] }));
  await RouterTestingHarness.create('/admin/estoque');
  expect(TestBed.inject(Router).url).toBe('/dashboard'); expect(api.listar).not.toHaveBeenCalled();
 });
 it('exige autenticação', async () => {
  auth.estaAutenticado.mockReturnValue(false); await RouterTestingHarness.create('/admin/estoque');
  expect(TestBed.inject(Router).url).toContain('/login?retorno='); expect(api.listar).not.toHaveBeenCalled();
 });
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { Perfil } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { ParametroService } from '../../core/services/parametro.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { administracaoRoutes } from './administracao.routes';

@Component({ template: 'Área de destino' })
class DestinoComponent {}

describe('Rotas administrativas', () => {
  const auth = { estaAutenticado: vi.fn(), validarSessao: vi.fn(), obterRotaInicial: vi.fn(), logout: vi.fn() };
  const usuarios = { listar: vi.fn(), buscar: vi.fn() };
  const parametros = { buscarPrecoKg: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks(); auth.estaAutenticado.mockReturnValue(true); auth.obterRotaInicial.mockReturnValue('/dashboard');
    auth.validarSessao.mockReturnValue(of({ email: 'admin@example.invalid', perfis: ['ROLE_ADMIN'] }));
    usuarios.listar.mockReturnValue(of({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0 }));
    usuarios.buscar.mockReturnValue(of({ id: 7, nome: 'Nome', email: 'nome@example.invalid', perfis: ['ROLE_CAIXA'] }));
    parametros.buscarPrecoKg.mockReturnValue(of({ valor: 59.9, dataAtualizacao: '2026-09-01T12:00:00Z', usuarioAtualizacaoId: null }));
    await TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'admin', children: administracaoRoutes },
        { path: 'dashboard', component: DestinoComponent }, { path: 'login', component: DestinoComponent }]),
      { provide: AuthService, useValue: auth }, { provide: UsuarioService, useValue: usuarios }, { provide: ParametroService, useValue: parametros }
    ] }).compileComponents();
  });

  it.each(['/admin/usuarios', '/admin/usuarios/novo', '/admin/usuarios/7/editar', '/admin/parametros'])
    ('deve permitir administrador em %s', async url => {
      const harness = await RouterTestingHarness.create(url);
      expect(TestBed.inject(Router).url).toBe(url);
      expect(harness.routeNativeElement!.querySelector('h1')).not.toBeNull();
    });

  const negados = (['ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'] as Perfil[])
    .flatMap(perfil => ['/admin/usuarios', '/admin/usuarios/novo', '/admin/usuarios/7/editar', '/admin/parametros'].map(url => [perfil, url]));
  it.each(negados)('deve impedir %s de abrir diretamente %s', async (perfil, url) => {
    auth.validarSessao.mockReturnValue(of({ email: 'outro@example.invalid', perfis: [perfil] }));
    await RouterTestingHarness.create(url);
    expect(TestBed.inject(Router).url).toBe('/dashboard');
    expect(usuarios.listar).not.toHaveBeenCalled(); expect(usuarios.buscar).not.toHaveBeenCalled(); expect(parametros.buscarPrecoKg).not.toHaveBeenCalled();
  });

  it('deve preservar rota de retorno para usuário sem sessão', async () => {
    auth.estaAutenticado.mockReturnValue(false);
    await RouterTestingHarness.create('/admin/parametros');
    expect(TestBed.inject(Router).url).toContain('/login?retorno=%2Fadmin%2Fparametros');
  });

  it('deve revalidar perfil ao trocar de tela e encerrar sessão pelo layout', async () => {
    const harness = await RouterTestingHarness.create('/admin/usuarios');
    auth.validarSessao.mockReturnValue(of({ email: 'admin@example.invalid', perfis: ['ROLE_CAIXA'] }));
    await harness.navigateByUrl('/admin/parametros');
    expect(TestBed.inject(Router).url).toBe('/dashboard'); expect(parametros.buscarPrecoKg).not.toHaveBeenCalled();
    auth.validarSessao.mockReturnValue(of({ email: 'admin@example.invalid', perfis: ['ROLE_ADMIN'] }));
    await harness.navigateByUrl('/admin');
    expect(TestBed.inject(Router).url).toBe('/admin/usuarios');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    (harness.routeNativeElement!.querySelector('header button') as HTMLButtonElement).click();
    expect(auth.logout).toHaveBeenCalled(); expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});

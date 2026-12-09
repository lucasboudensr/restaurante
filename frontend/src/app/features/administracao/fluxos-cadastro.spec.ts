import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { ProdutoFormComponent } from './produtos/produto-form.component';
import { UsuarioFormComponent } from './usuarios/usuario-form.component';
import { ProdutoService } from '../../core/services/produto.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { AuthService } from '../../core/services/auth.service';
import { Produto } from '../../core/models/produto.model';
import { UsuarioAdministrativo } from '../../core/models/administracao.model';

describe('Fluxos de troca e recuperação de cadastro', () => {
  const categoria = { id: 1, nome: 'Bebidas', ativo: true };
  const produto: Produto = { id: 1, nome: 'Primeiro', codigoBarras: '001', preco: 12,
    categoria, ativo: true, dataCriacao: '', dataAtualizacao: '' };
  const usuario: UsuarioAdministrativo = { id: 1, nome: 'Primeiro', email: 'op@example.invalid',
    ativo: true, perfis: ['ROLE_CAIXA'], dataCriacao: '', versao: 0 };
  const produtos = { buscar: vi.fn(), atualizar: vi.fn(), listarCategorias: vi.fn() };
  const usuarios = { buscar: vi.fn(), atualizar: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    produtos.listarCategorias.mockReturnValue(of([categoria]));
    produtos.buscar.mockReturnValue(of(produto));
    usuarios.buscar.mockReturnValue(of(usuario));
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'produtos/:id/editar', component: ProdutoFormComponent },
        { path: 'usuarios/:id/editar', component: UsuarioFormComponent }]),
      { provide: ProdutoService, useValue: produtos }, { provide: UsuarioService, useValue: usuarios },
      { provide: AuthService, useValue: { obterUsuario: () => ({ email: 'admin@example.invalid' }), logout: vi.fn() } }
    ] });
  });
  it('não preenche o segundo produto com a resposta de gravação do primeiro', async () => {
    const resposta = new Subject<Produto>();
    produtos.atualizar.mockReturnValue(resposta);
    const h = await RouterTestingHarness.create('/produtos/1/editar');
    h.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
    produtos.buscar.mockReturnValue(of({ ...produto, id: 2, nome: 'Segundo' }));
    await h.navigateByUrl('/produtos/2/editar');
    resposta.next(produto);
    expect(resposta.observed).toBe(false);
    expect(h.routeNativeElement?.querySelector<HTMLInputElement>('#nome')?.value).toBe('Segundo');
    expect(h.routeNativeElement?.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(false);
  });
  it('não sai do segundo usuário por causa da gravação pendente do primeiro', async () => {
    const resposta = new Subject<UsuarioAdministrativo>();
    usuarios.atualizar.mockReturnValue(resposta);
    const h = await RouterTestingHarness.create('/usuarios/1/editar');
    h.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
    usuarios.buscar.mockReturnValue(of({ ...usuario, id: 2, nome: 'Segundo' }));
    await h.navigateByUrl('/usuarios/2/editar');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate');
    resposta.next(usuario);
    expect(resposta.observed).toBe(false);
    expect(navegar).not.toHaveBeenCalled();
    expect(h.routeNativeElement?.querySelector<HTMLInputElement>('#nome')?.value).toBe('Segundo');
  });
  it('permite recarregar a versão do usuário após conflito e salvar novamente', async () => {
    usuarios.atualizar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const h = await RouterTestingHarness.create('/usuarios/1/editar');
    h.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
    h.detectChanges();
    usuarios.buscar.mockReturnValue(of({ ...usuario, nome: 'Atualizado', versao: 2 }));
    const recarregar = Array.from(h.routeNativeElement!.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Recarregar cadastro'));
    expect(recarregar).toBeDefined();
    recarregar!.click();
    h.detectChanges();
    expect(h.routeNativeElement?.querySelector<HTMLInputElement>('#nome')?.value).toBe('Atualizado');
    h.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
    expect(usuarios.atualizar).toHaveBeenLastCalledWith(1, expect.objectContaining({ versao: 2 }));
  });
});

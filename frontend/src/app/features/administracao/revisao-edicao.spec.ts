import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, Subject } from 'rxjs';
import { ProdutoFormComponent } from './produtos/produto-form.component';
import { UsuarioFormComponent } from './usuarios/usuario-form.component';
import { UsuarioListComponent } from './usuarios/usuario-list.component';
import { ProdutoService } from '../../core/services/produto.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { AuthService } from '../../core/services/auth.service';
import { Produto } from '../../core/models/produto.model';

describe('Regressões de edição e concorrência', () => {
 const categoria = { id: 1, nome: 'Bebidas', ativo: true };
 const produto: Produto = { id: 1, nome: 'Primeiro', codigoBarras: '001', preco: 12, categoria, ativo: true, dataCriacao: '', dataAtualizacao: '' };
 const usuario = { id: 7, nome: 'Operador', email: 'op@example.invalid', ativo: true, perfis: ['ROLE_CAIXA'], dataCriacao: '', versao: 4 };
 const produtos = { buscar: vi.fn(), atualizar: vi.fn(), listarCategorias: vi.fn() };
 const usuarios = { buscar: vi.fn(), atualizar: vi.fn(), listar: vi.fn(), alterarAtivo: vi.fn() };
 beforeEach(() => {
  vi.resetAllMocks(); produtos.listarCategorias.mockReturnValue(of([categoria])); produtos.buscar.mockReturnValue(of(produto)); produtos.atualizar.mockReturnValue(of(produto));
  usuarios.buscar.mockReturnValue(of(usuario)); usuarios.atualizar.mockReturnValue(of(usuario)); usuarios.alterarAtivo.mockReturnValue(of(usuario));
  usuarios.listar.mockReturnValue(of({ content: [usuario], number: 0, totalPages: 1, totalElements: 1, size: 20 }));
  TestBed.configureTestingModule({ providers: [
   provideRouter([{ path: 'produtos/:id/editar', component: ProdutoFormComponent }, { path: 'usuarios/:id/editar', component: UsuarioFormComponent }]),
   { provide: ProdutoService, useValue: produtos }, { provide: UsuarioService, useValue: usuarios },
   { provide: AuthService, useValue: { obterUsuario: () => ({ email: 'admin@example.invalid' }), logout: vi.fn() } }
  ] });
 });
 it('atualiza produto e cancela consulta anterior ao mudar parâmetro da rota', async () => {
  const atrasada = new Subject<Produto>(); produtos.buscar.mockReturnValueOnce(atrasada);
  const harness = await RouterTestingHarness.create('/produtos/1/editar');
  produtos.buscar.mockReturnValue(of({ ...produto, id: 2, nome: 'Segundo' }));
  await harness.navigateByUrl('/produtos/2/editar');
  expect(atrasada.observed).toBe(false);
  expect(harness.routeNativeElement?.querySelector<HTMLInputElement>('#nome')?.value).toBe('Segundo');
  harness.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
  expect(produtos.atualizar).toHaveBeenCalledWith(2, expect.objectContaining({ nome: 'Segundo' }));
 });
 it('envia a versão carregada ao salvar usuário', async () => {
  const harness = await RouterTestingHarness.create('/usuarios/7/editar');
  vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  harness.routeNativeElement?.querySelector('form')?.dispatchEvent(new Event('submit'));
  expect(usuarios.atualizar).toHaveBeenCalledWith(7, expect.objectContaining({ versao: 4 }));
 });
 it('envia versão ao inativar usuário pela lista', () => {
  const f = TestBed.createComponent(UsuarioListComponent); f.detectChanges();
  const botao = Array.from(f.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(b => b.textContent?.trim() === 'Inativar');
  botao?.click(); expect(usuarios.alterarAtivo).toHaveBeenCalledWith(7, false, 4);
 });
});

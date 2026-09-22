import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, Subject, throwError } from 'rxjs';
import { UsuarioAdministrativo } from '../../../core/models/administracao.model';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioFormComponent } from './usuario-form.component';

describe('UsuarioFormComponent', () => {
  const usuario: UsuarioAdministrativo = { id: 7, nome: 'Operador', email: 'operador@example.invalid', ativo: true, perfis: ['ROLE_CAIXA'], dataCriacao: '2026-09-01T12:00:00' };
  const service = { buscar: vi.fn(), criar: vi.fn(), atualizar: vi.fn() };
  const auth = { obterUsuario: vi.fn(), logout: vi.fn() };
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    service.buscar.mockReturnValue(of(usuario)); service.criar.mockReturnValue(of(usuario)); service.atualizar.mockReturnValue(of(usuario));
    auth.obterUsuario.mockReturnValue({ email: 'admin@example.invalid' });
    await TestBed.configureTestingModule({ providers: [
      provideRouter([
        { path: 'admin/usuarios/novo', component: UsuarioFormComponent },
        { path: 'admin/usuarios/:id/editar', component: UsuarioFormComponent }
      ]),
      { provide: UsuarioService, useValue: service }, { provide: AuthService, useValue: auth }
    ] }).compileComponents();
  });

  async function abrir(url = '/admin/usuarios/novo') {
    harness = await RouterTestingHarness.create(url);
    return vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }
  function input(id: string, value: string) {
    const campo = harness.routeNativeElement!.querySelector(`#${id}`) as HTMLInputElement;
    campo.value = value; campo.dispatchEvent(new Event('input'));
  }
  function perfil(valor: string, checked: boolean) {
    const campo = harness.routeNativeElement!.querySelector(`input[value="${valor}"]`) as HTMLInputElement;
    campo.checked = checked; campo.dispatchEvent(new Event('change'));
  }
  function salvar() { harness.routeNativeElement!.querySelector('form')!.dispatchEvent(new Event('submit')); harness.detectChanges(); }
  function preencher() { input('nome', ' Operador '); input('email', 'OPERADOR@example.invalid'); input('senha', 'Senha-Teste@123'); perfil('ROLE_CAIXA', true); }

  it('deve validar campos obrigatórios e seleção de perfis antes de cadastrar', async () => {
    await abrir(); salvar();
    expect(service.criar).not.toHaveBeenCalled();
    expect(harness.routeNativeElement!.textContent).toContain('Selecione pelo menos um perfil');
    input('nome', 'Nome'); input('email', 'inválido'); input('senha', 'curta'); salvar();
    expect(harness.routeNativeElement!.textContent).toContain('Informe um e-mail válido');
    expect(service.criar).not.toHaveBeenCalled();
  });

  it('deve cadastrar com múltiplos perfis, normalizar os dados e voltar à lista', async () => {
    const navegar = await abrir(); preencher(); perfil('ROLE_BALANCA', true); perfil('ROLE_CAIXA', false); salvar();
    expect(service.criar).toHaveBeenCalledWith({ nome: 'Operador', email: 'operador@example.invalid', senha: 'Senha-Teste@123', perfis: ['ROLE_BALANCA'] });
    expect(navegar).toHaveBeenCalledWith(['/admin/usuarios']);
    expect((harness.routeNativeElement!.querySelector('#senha') as HTMLInputElement).value).toBe('');
  });

  it('deve carregar edição sem senha e preservar o hash quando ela for omitida', async () => {
    await abrir('/admin/usuarios/7/editar');
    expect(service.buscar).toHaveBeenCalledWith(7);
    expect((harness.routeNativeElement!.querySelector('#senha') as HTMLInputElement).value).toBe('');
    expect((harness.routeNativeElement!.querySelector('input[value="ROLE_CAIXA"]') as HTMLInputElement).checked).toBe(true);
    salvar();
    expect(service.atualizar).toHaveBeenCalledWith(7, { nome: usuario.nome, email: usuario.email, perfis: usuario.perfis, senha: undefined });
  });

  it('deve enviar nova senha somente se preenchida e impedir envio duplicado', async () => {
    const resposta = new Subject<UsuarioAdministrativo>();
    service.atualizar.mockReturnValue(resposta);
    await abrir('/admin/usuarios/7/editar'); input('senha', 'Nova-Senha@123'); salvar(); salvar();
    expect(service.atualizar).toHaveBeenCalledTimes(1);
    expect(service.atualizar.mock.calls[0][1].senha).toBe('Nova-Senha@123');
    expect((harness.routeNativeElement!.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(true);
    resposta.next(usuario); resposta.complete(); harness.detectChanges();
  });

  it('deve manter dados e apresentar conflito de e-mail sem expor erro interno', async () => {
    service.criar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: 'erro interno' })));
    await abrir(); preencher(); salvar();
    expect(harness.routeNativeElement!.textContent).toContain('e-mail já está em uso');
    expect(harness.routeNativeElement!.textContent).not.toContain('erro interno');
    expect((harness.routeNativeElement!.querySelector('#nome') as HTMLInputElement).value).toBe(' Operador ');
  });

  it('deve permitir nova tentativa após falha ao carregar e cancelar sem salvar', async () => {
    service.buscar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 404 })));
    const navegar = await abrir('/admin/usuarios/7/editar');
    expect(harness.routeNativeElement!.querySelector('form')).toBeNull();
    (harness.routeNativeElement!.querySelector('button') as HTMLButtonElement).click(); harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector('form')).not.toBeNull();
    const cancelar = Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Cancelar')!;
    cancelar.click(); expect(navegar).toHaveBeenCalledWith(['/admin/usuarios']); expect(service.atualizar).not.toHaveBeenCalled();
  });

  it('deve rejeitar identificador inválido sem consultar API', async () => {
    await abrir('/admin/usuarios/invalido/editar');
    expect(service.buscar).not.toHaveBeenCalled();
    expect(harness.routeNativeElement!.textContent).toContain('usuário informado não é válido');
  });

  it('deve carregar o novo usuário ao mudar o ID sem recriar a rota', async () => {
    await abrir('/admin/usuarios/7/editar');
    service.buscar.mockReturnValue(of({ ...usuario, id: 8, nome: 'Outro usuário' }));
    await harness.navigateByUrl('/admin/usuarios/8/editar');
    expect(service.buscar).toHaveBeenLastCalledWith(8);
    expect((harness.routeNativeElement!.querySelector('#nome') as HTMLInputElement).value).toBe('Outro usuário');
    salvar(); expect(service.atualizar.mock.calls[0][0]).toBe(8);
  });

  it.each([
    { email: 'novo@example.invalid', perfis: ['ROLE_ADMIN'] as UsuarioAdministrativo['perfis'] },
    { email: usuario.email, perfis: ['ROLE_CAIXA'] as UsuarioAdministrativo['perfis'] }
  ])('deve pedir novo login ao alterar o próprio acesso: %s', async alteracao => {
    auth.obterUsuario.mockReturnValue({ email: usuario.email });
    service.atualizar.mockReturnValue(of({ ...usuario, ...alteracao }));
    const navegar = await abrir('/admin/usuarios/7/editar'); salvar();
    expect(auth.logout).toHaveBeenCalled(); expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});

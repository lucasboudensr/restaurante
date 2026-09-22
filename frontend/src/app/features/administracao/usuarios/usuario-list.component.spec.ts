import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { Pagina, UsuarioAdministrativo } from '../../../core/models/administracao.model';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioListComponent } from './usuario-list.component';

describe('UsuarioListComponent', () => {
  const usuario: UsuarioAdministrativo = { id: 7, nome: 'Operador', email: 'operador@example.invalid', ativo: true, perfis: ['ROLE_CAIXA'], dataCriacao: '2026-09-01T12:00:00' };
  const pagina: Pagina<UsuarioAdministrativo> = { content: [usuario], number: 0, size: 20, totalElements: 21, totalPages: 2 };
  const service = { listar: vi.fn(), alterarAtivo: vi.fn() };
  const auth = { obterUsuario: vi.fn(), logout: vi.fn() };
  let fixture: ComponentFixture<UsuarioListComponent>;

  beforeEach(async () => {
    vi.resetAllMocks();
    service.listar.mockReturnValue(of(pagina));
    auth.obterUsuario.mockReturnValue({ email: 'admin@example.invalid' });
    await TestBed.configureTestingModule({ imports: [UsuarioListComponent], providers: [provideRouter([]),
      { provide: UsuarioService, useValue: service }, { provide: AuthService, useValue: auth }]
    }).compileComponents();
  });

  function criar() { fixture = TestBed.createComponent(UsuarioListComponent); fixture.detectChanges(); }
  function botao(texto: string): HTMLButtonElement {
    return Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(b => b.textContent?.trim() === texto)!;
  }
  function filtrar(texto: string) {
    const input = fixture.nativeElement.querySelector('#filtro') as HTMLInputElement;
    input.value = texto; input.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('deve renderizar usuários, badges, links e navegar pelas páginas', () => {
    criar();
    expect(fixture.nativeElement.textContent).toContain('Operador');
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Ativo');
    expect(fixture.nativeElement.querySelector('.perfil').textContent).toBe('Caixa');
    expect(fixture.nativeElement.querySelector('a[aria-label="Editar Operador"]').getAttribute('href')).toBe('/admin/usuarios/7/editar');
    expect(botao('Anterior').disabled).toBe(true);
    service.listar.mockReturnValue(of({ ...pagina, number: 1 }));
    botao('Próxima').click(); fixture.detectChanges();
    expect(service.listar).toHaveBeenLastCalledWith('', 1, 20);
    expect(botao('Próxima').disabled).toBe(true);
    botao('Anterior').click();
    expect(service.listar).toHaveBeenLastCalledWith('', 0, 20);
  });

  it('deve aplicar filtro e tamanho, reiniciar paginação e limpar busca', () => {
    criar();
    const select = fixture.nativeElement.querySelector('#tamanho') as HTMLSelectElement;
    select.selectedIndex = 0; select.dispatchEvent(new Event('change'));
    filtrar('  Operador  ');
    expect(service.listar).toHaveBeenLastCalledWith('Operador', 0, 10);
    botao('Limpar').click();
    expect(service.listar).toHaveBeenLastCalledWith('', 0, 10);
    filtrar('a'.repeat(151));
    expect(fixture.nativeElement.textContent).toContain('Use até 150');
  });

  it('deve cancelar consultas antigas e mostrar carregamento e estado vazio', () => {
    const primeira = new Subject<Pagina<UsuarioAdministrativo>>();
    const segunda = new Subject<Pagina<UsuarioAdministrativo>>();
    service.listar.mockReturnValueOnce(primeira).mockReturnValueOnce(segunda);
    criar(); expect(fixture.nativeElement.textContent).toContain('Carregando usuários');
    filtrar('inexistente'); expect(primeira.observed).toBe(false);
    segunda.next({ ...pagina, content: [], totalElements: 0, totalPages: 0 }); segunda.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nenhum usuário encontrado');
    expect(botao('Próxima').disabled).toBe(true);
  });

  it('deve permitir tentar novamente quando a consulta falhar', () => {
    service.listar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    criar(); expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Não foi possível carregar');
    botao('Tentar novamente').click(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Operador');
  });

  it('deve atualizar status somente após sucesso e impedir cliques duplicados', () => {
    const resposta = new Subject<UsuarioAdministrativo>();
    service.alterarAtivo.mockReturnValue(resposta);
    criar(); botao('Inativar').click(); fixture.detectChanges();
    expect(service.alterarAtivo).toHaveBeenCalledWith(7, false);
    expect(botao('Salvando…').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Ativo');
    resposta.next({ ...usuario, ativo: false }); resposta.complete(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Inativo');
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('inativado');
    service.alterarAtivo.mockReturnValue(of(usuario)); botao('Ativar').click();
    expect(service.alterarAtivo).toHaveBeenLastCalledWith(7, true);
  });

  it('deve preservar status quando a alteração falhar', () => {
    service.alterarAtivo.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    criar(); botao('Inativar').click(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('não tem permissão');
    expect(fixture.nativeElement.querySelector('.badge').textContent).toBe('Ativo');
  });

  it('deve encerrar sessão ao inativar a própria conta', () => {
    auth.obterUsuario.mockReturnValue({ email: usuario.email });
    service.alterarAtivo.mockReturnValue(of({ ...usuario, ativo: false }));
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    criar(); botao('Inativar').click();
    expect(auth.logout).toHaveBeenCalled(); expect(navegar).toHaveBeenCalledWith(['/login']);
  });
});

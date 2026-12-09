import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from '../../app';
import { operacaoPendenteGuard } from '../../core/guards/operacao-pendente.guard';
import { Perfil } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { rotaAtiva } from '../../shared/utils/navegacao';
import { rotuloPagamento } from '../../shared/utils/pagamento';

let criadas = 0;
let liberada = true;
@Component({ template: '<h1>Tela</h1>' })
class TelaComponent { constructor() { criadas++; } podeSair() { return liberada; } }

describe('Moldura das áreas autenticadas', () => {
  let perfis: Perfil[];
  let fixture: ComponentFixture<App>;
  const auth = { estaAutenticado: vi.fn(), possuiPerfil: vi.fn(), obterUsuario: vi.fn(), logout: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks(); criadas = 0; liberada = true; perfis = ['ROLE_ADMIN'];
    auth.estaAutenticado.mockReturnValue(true);
    auth.possuiPerfil.mockImplementation((p: Perfil[]) => p.some(x => perfis.includes(x)));
    auth.obterUsuario.mockImplementation(() => ({ email: 'equipe@example.invalid', perfis }));
    TestBed.configureTestingModule({ imports: [App], providers: [
      provideRouter([
        { path: 'caixa', component: TelaComponent, canDeactivate: [operacaoPendenteGuard] },
        ...['login', 'status', 'comandas', 'admin', 'balanca'].map(path => ({ path, component: TelaComponent }))
      ]),
      { provide: AuthService, useValue: auth }] });
    fixture = TestBed.createComponent(App); fixture.detectChanges();
  });

  async function abrir(url: string) { await TestBed.inject(Router).navigateByUrl(url); fixture.detectChanges(); return fixture.nativeElement as HTMLElement; }
  const links = (el: HTMLElement) => Array.from(el.querySelectorAll('header nav a')).map(a => a.getAttribute('href'));

  it.each([
    ['ROLE_ADMIN', ['/inicio', '/pesagem', '/comandas', '/vendas', '/dashboard', '/admin/estoque', '/admin/produtos', '/admin/produtos/consultar-codigo', '/admin/categorias', '/admin/usuarios', '/admin/parametros']],
    ['ROLE_GERENTE', ['/inicio', '/pesagem', '/comandas', '/vendas', '/dashboard', '/admin/estoque', '/admin/produtos', '/admin/produtos/consultar-codigo', '/admin/categorias']],
    ['ROLE_CAIXA', ['/inicio', '/caixa', '/pesagem', '/comandas', '/vendas']],
    ['ROLE_BALANCA', ['/inicio', '/pesagem', '/comandas']]
  ] as [Perfil, string[]][])('mostra a %s somente os acessos do perfil', async (perfil, esperados) => {
    perfis = [perfil];
    expect(links(await abrir('/comandas'))).toEqual(esperados);
  });

  it('não envolve login nem administração e cria cada tela uma única vez', async () => {
    expect((await abrir('/login')).querySelector('header')).toBeNull();
    expect((await abrir('/comandas')).querySelector('header')).not.toBeNull();
    expect(criadas).toBe(2);
    expect((await abrir('/admin')).querySelector('header')).toBeNull();
  });

  it('exibe só a marca em página pública sem sessão', async () => {
    auth.estaAutenticado.mockReturnValue(false);
    const el = await abrir('/status');
    expect(el.querySelector('header')).toBeNull();
    expect(el.querySelector('.publica app-marca')).not.toBeNull();
  });

  it('destaca a pesagem na rota exclusiva da balança e fecha o menu móvel ao navegar', async () => {
    const el = await abrir('/balanca');
    expect(el.querySelector('[aria-current=page]')?.getAttribute('href')).toBe('/pesagem');
    const menu = el.querySelector('.alternar') as HTMLButtonElement;
    menu.click(); fixture.detectChanges(); expect(menu.getAttribute('aria-expanded')).toBe('true');
    await abrir('/comandas'); expect(menu.getAttribute('aria-expanded')).toBe('false');
  });

  it('pula para o conteúdo sem trocar de rota', async () => {
    const el = await abrir('/comandas'); document.body.appendChild(el);
    (el.querySelector('.pular') as HTMLAnchorElement).click();
    expect(document.activeElement).toBe(el.querySelector('.conteudo'));
    expect(TestBed.inject(Router).url).toBe('/comandas');
  });

  it('preserva a sessão se uma operação pendente recusar a saída e encerra quando liberada', async () => {
    const el = await abrir('/caixa'); const sair = el.querySelector('header button') as HTMLButtonElement;
    liberada = false; sair.click(); await fixture.whenStable();
    expect(auth.logout).not.toHaveBeenCalled(); expect(TestBed.inject(Router).url).toBe('/caixa');
    liberada = true; sair.click(); await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/login'); expect(auth.logout).toHaveBeenCalledOnce();
  });
});

describe('Rótulos e rota ativa', () => {
  it.each([['/admin/produtos/consultar-codigo', '/admin/produtos/consultar-codigo'], ['/admin/produtos/7/editar', '/admin/produtos'],
    ['/comandas/4/extrato?x=1', '/comandas'], ['/status', '']])('associa %s a "%s"', (url, rota) => expect(rotaAtiva(url)).toBe(rota));
  it('traduz formas de pagamento e preserva valor desconhecido', () => {
    expect(rotuloPagamento('CARTAO_DEBITO')).toBe('Cartão de débito'); expect(rotuloPagamento('OUTRA')).toBe('OUTRA');
  });
});

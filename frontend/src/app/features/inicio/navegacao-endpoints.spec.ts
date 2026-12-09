import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, Subject, throwError } from 'rxjs';
import { InicioComponent } from './inicio.component';
import { MinhaContaComponent } from '../auth/minha-conta/minha-conta.component';
import { StatusComponent } from '../status/status.component';
import { CategoriaListComponent } from '../administracao/categorias/categoria-list.component';
import { ProdutoConsultaComponent } from '../administracao/produtos/produto-consulta.component';
import { ComandaDetalhesComponent } from '../comandas/comanda-detalhes.component';
import { EstoqueComponent } from '../estoque/estoque.component';
import { AuthService } from '../../core/services/auth.service';
import { HealthService } from '../../core/services/health.service';
import { ProdutoService } from '../../core/services/produto.service';
import { ComandaService } from '../../core/services/comanda.service';
import { EstoqueService } from '../../core/services/estoque.service';
import { Comanda } from '../../core/models/comanda.model';
import { Produto } from '../../core/models/produto.model';
import { Perfil, Usuario } from '../../core/models/usuario.model';
import { routes } from '../../app.routes';
import { authGuard } from '../../core/guards/auth.guard';
import { roleGuard } from '../../core/guards/role.guard';
import { environment } from '../../../environments/environment';

const categoria = { id: 1, nome: 'Bebidas', ativo: true };
const produto: Produto = { id: 7, nome: 'Suco', codigoBarras: '00123', preco: 7.25, categoria, ativo: true,
  dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' };
const comanda: Comanda = { id: 9, numero: 42, status: 'EM_USO', versao: 2,
  dataCriacao: '2026-10-01T12:00:00Z', dataAtualizacao: '2026-10-01T12:00:00Z' };
const todos: Perfil[] = ['ROLE_ADMIN', 'ROLE_GERENTE', 'ROLE_CAIXA', 'ROLE_BALANCA'];

describe('Acessos a partir do início', () => {
  it.each(todos)('oferece apenas funcionalidades permitidas a %s', perfil => {
    TestBed.configureTestingModule({ imports: [InicioComponent], providers: [provideRouter([]),
      { provide: AuthService, useValue: { possuiPerfil: (p: Perfil[]) => p.includes(perfil) } }] });
    const f = TestBed.createComponent(InicioComponent); f.detectChanges();
    const links = Array.from(f.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>).map(a => a.getAttribute('href'));
    expect(links).toEqual(expect.arrayContaining(['/comandas', '/pesagem', '/minha-conta', '/status']));
    const gerencia = perfil === 'ROLE_ADMIN' || perfil === 'ROLE_GERENTE';
    for (const path of ['/admin/estoque','/admin/produtos','/admin/produtos/consultar-codigo','/admin/categorias']) {
      expect(links.includes(path)).toBe(gerencia);
    }
    expect(links.includes('/admin/usuarios')).toBe(perfil === 'ROLE_ADMIN');
    expect(links.includes('/admin/parametros')).toBe(perfil === 'ROLE_ADMIN');
  });
  it('declara rotas protegidas e deixa apenas status público entre as novas telas', async () => {
    for (const path of ['inicio','minha-conta','pesagem','comandas/:id/detalhes']) {
      const r = routes.find(r => r.path === path)!;
      expect(r.canActivate).toEqual([authGuard,roleGuard]); expect(r.data!['perfis']).toEqual(todos);
      expect(await (r.loadComponent as () => Promise<unknown>)()).toBeTruthy();
    }
    const status = routes.find(r => r.path === 'status')!;
    expect(status.canActivate).toBeUndefined();
    expect(await (status.loadComponent as () => Promise<unknown>)()).toBe(StatusComponent);
  });
});

describe('Navegação com guardas e páginas relacionadas', () => {
  let perfis: Perfil[];
  const auth = { estaAutenticado: vi.fn(), validarSessao: vi.fn(), possuiPerfil: vi.fn(), obterRotaInicial: vi.fn(), logout: vi.fn() };
  const produtos = { listarCategorias: vi.fn(), buscarPorCodigoBarras: vi.fn() };
  const comandas = { precoPesagem: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); perfis = ['ROLE_ADMIN'];
    auth.estaAutenticado.mockReturnValue(true);
    auth.validarSessao.mockImplementation(() => of({ email: 'equipe@example.invalid', perfis }));
    auth.possuiPerfil.mockImplementation((p: Perfil[]) => p.some(x => perfis.includes(x)));
    auth.obterRotaInicial.mockReturnValue('/inicio');
    produtos.listarCategorias.mockReturnValue(of([categoria]));
    comandas.precoPesagem.mockReturnValue(of({ precoKg: '59.90' }));
    TestBed.configureTestingModule({ providers: [provideRouter(routes),
      { provide: AuthService, useValue: auth }, { provide: ProdutoService, useValue: produtos },
      { provide: ComandaService, useValue: comandas }] });
  });
  it.each(['ROLE_ADMIN','ROLE_GERENTE'] as Perfil[])('abre categorias e consulta de código para %s', async perfil => {
    perfis = [perfil];
    const h = await RouterTestingHarness.create('/inicio');
    expect(h.routeNativeElement!.querySelector('a[href="/admin/categorias"]')).not.toBeNull();
    await h.navigateByUrl('/admin/categorias');
    expect(h.routeNativeElement!.textContent).toContain('Bebidas');
    expect(h.routeNativeElement!.querySelector('a[href="/inicio"]')).not.toBeNull();
    await h.navigateByUrl('/admin/produtos/consultar-codigo');
    expect(h.routeNativeElement!.querySelector('#codigo-consulta')).not.toBeNull();
    expect(h.routeNativeElement!.querySelector('a[href="/admin/produtos"]')).not.toBeNull();
  });
  it.each(['ROLE_CAIXA','ROLE_BALANCA'] as Perfil[])('nega telas gerenciais a %s antes de acessar a API', async perfil => {
    perfis = [perfil]; const h = await RouterTestingHarness.create('/admin/categorias');
    expect(TestBed.inject(Router).url).toBe('/inicio'); expect(produtos.listarCategorias).not.toHaveBeenCalled();
    await h.navigateByUrl('/admin/produtos/consultar-codigo');
    expect(TestBed.inject(Router).url).toBe('/inicio'); expect(produtos.buscarPorCodigoBarras).not.toHaveBeenCalled();
  });
  it.each(todos)('permite pesagem a %s com a comanda selecionada', async perfil => {
    perfis = [perfil]; const h = await RouterTestingHarness.create('/pesagem?numero=42');
    expect(TestBed.inject(Router).url).toBe('/pesagem?numero=42');
    expect((h.routeNativeElement!.querySelector('#numero') as HTMLInputElement).value).toBe('42');
    expect(h.routeNativeElement!.querySelector('a[href="/comandas/42/extrato"]')).not.toBeNull();
    expect(h.routeNativeElement!.querySelector('a[href="/inicio"]')).not.toBeNull();
  });
});

describe('Consulta por código de barras', () => {
  const api = { buscarPorCodigoBarras: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.buscarPorCodigoBarras.mockReturnValue(of(produto));
    TestBed.configureTestingModule({ imports: [ProdutoConsultaComponent], providers: [provideRouter([]), { provide: ProdutoService, useValue: api }] });
  });
  it('consulta código exato, exibe o resultado e links de edição e estoque', () => {
    const f = TestBed.createComponent(ProdutoConsultaComponent); const c = f.componentInstance;
    c.codigo = ' 00123 '; c.consultar(); f.detectChanges();
    expect(api.buscarPorCodigoBarras).toHaveBeenCalledWith('00123');
    expect(f.nativeElement.textContent).toContain('Suco');
    expect(f.nativeElement.querySelector('a[href="/admin/produtos/7/editar"]')).not.toBeNull();
    expect(f.nativeElement.querySelector('a[href="/admin/estoque?filtro=00123"]')).not.toBeNull();
    c.produto.set({ ...produto, ativo: false }); f.detectChanges(); expect(f.nativeElement.textContent).toContain('Inativo');
  });
  it.each(['', ' ', 'a'.repeat(51)])('recusa código inválido', codigo => {
    const c = TestBed.createComponent(ProdutoConsultaComponent).componentInstance;
    c.codigo = codigo; c.consultar(); expect(api.buscarPorCodigoBarras).not.toHaveBeenCalled(); expect(c.erro()).not.toBe('');
  });
  it.each([404,500])('limpa o resultado anterior e permite recuperar erro %s', status => {
    const c = TestBed.createComponent(ProdutoConsultaComponent).componentInstance;
    c.codigo = '123'; c.consultar();
    api.buscarPorCodigoBarras.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
    c.consultar(); expect(c.produto()).toBeNull(); expect(c.erro()).not.toBe(''); expect(c.carregando()).toBe(false);
    c.consultar(); expect(c.produto()).toBe(produto); expect(c.erro()).toBe('');
  });
  it('impede consultas paralelas e cancela a requisição ao sair', () => {
    const resposta = new Subject<Produto>(); api.buscarPorCodigoBarras.mockReturnValue(resposta);
    const f = TestBed.createComponent(ProdutoConsultaComponent); const c = f.componentInstance;
    c.codigo = '123'; c.consultar(); c.consultar(); expect(api.buscarPorCodigoBarras).toHaveBeenCalledTimes(1);
    f.destroy(); expect(resposta.observed).toBe(false);
  });
});

describe('Categorias disponíveis', () => {
  const api = { listarCategorias: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.listarCategorias.mockReturnValue(of([categoria, { id: 2, nome: 'Antiga', ativo: false }]));
    TestBed.configureTestingModule({ imports: [CategoriaListComponent], providers: [provideRouter([]), { provide: ProdutoService, useValue: api }] });
  });
  it('exibe categorias ativas e inativas sem oferecer mutações inexistentes na API', () => {
    const f = TestBed.createComponent(CategoriaListComponent); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Ativa'); expect(f.nativeElement.textContent).toContain('Inativa');
    expect(f.nativeElement.querySelectorAll('button')).toHaveLength(1);
    api.listarCategorias.mockReturnValue(of([])); f.componentInstance.carregar(); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Nenhuma categoria');
  });
  it('permite recuperar falha e impede atualização paralela', () => {
    api.listarCategorias.mockReturnValueOnce(throwError(() => new Error()));
    const c = TestBed.createComponent(CategoriaListComponent).componentInstance; expect(c.erro()).not.toBe('');
    const resposta = new Subject<typeof categoria[]>(); api.listarCategorias.mockReturnValue(resposta);
    c.carregar(); c.carregar(); expect(api.listarCategorias).toHaveBeenCalledTimes(2);
    resposta.next([categoria]); expect(c.categorias()).toEqual([categoria]); expect(c.erro()).toBe('');
  });
});

describe('Minha sessão', () => {
  const auth = { validarSessao: vi.fn(), logout: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); auth.validarSessao.mockReturnValue(of({ email: 'equipe@example.invalid', perfis: todos }));
    TestBed.configureTestingModule({ imports: [MinhaContaComponent], providers: [provideRouter([]), { provide: AuthService, useValue: auth }] });
  });
  it('mostra os dados retornados pela API, sem token, e permite sair', () => {
    const f = TestBed.createComponent(MinhaContaComponent); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('equipe@example.invalid');
    for (const rotulo of ['Administrador','Gerente','Caixa','Balança']) expect(f.nativeElement.textContent).toContain(rotulo);
    const navegar = vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    f.componentInstance.sair(); expect(auth.logout).toHaveBeenCalledOnce(); expect(navegar).toHaveBeenCalledWith(['/login']);
  });
  it('retira dados antigos após falha e permite repetir sem consultas paralelas', () => {
    const c = TestBed.createComponent(MinhaContaComponent).componentInstance;
    auth.validarSessao.mockReturnValueOnce(throwError(() => new Error())); c.carregar();
    expect(c.usuario()).toBeNull(); expect(c.erro()).not.toBe('');
    const resposta = new Subject<Usuario>(); auth.validarSessao.mockReturnValue(resposta);
    c.carregar(); c.carregar(); expect(auth.validarSessao).toHaveBeenCalledTimes(3);
    resposta.next({ email: 'equipe@example.invalid', perfis: ['ROLE_CAIXA'] }); expect(c.erro()).toBe(''); expect(c.carregando()).toBe(false);
  });
});

describe('Status público do sistema', () => {
  const api = { verificarBackend: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks(); api.verificarBackend.mockReturnValue(of({ status: 'ok' }));
    TestBed.configureTestingModule({ imports: [StatusComponent], providers: [provideRouter([]), { provide: HealthService, useValue: api }] });
  });
  it('informa disponibilidade com links de acesso', () => {
    const f = TestBed.createComponent(StatusComponent); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Sistema disponível.');
    expect(f.nativeElement.querySelector('a[href="/login"]')).not.toBeNull();
    api.verificarBackend.mockReturnValue(of({ status: 'outro' })); f.componentInstance.verificar();
    expect(f.componentInstance.mensagem()).toContain('indisponível');
  });
  it('recupera falhas sem apresentar detalhes internos e evita verificações paralelas', () => {
    api.verificarBackend.mockReturnValueOnce(throwError(() => new Error('detalhe interno')));
    const c = TestBed.createComponent(StatusComponent).componentInstance;
    expect(c.mensagem()).toContain('Tente novamente'); expect(c.mensagem()).not.toContain('detalhe interno');
    const resposta = new Subject<{ status: string }>(); api.verificarBackend.mockReturnValue(resposta);
    c.verificar(); c.verificar(); expect(api.verificarBackend).toHaveBeenCalledTimes(2);
    resposta.next({ status: 'ok' }); expect(c.carregando()).toBe(false);
  });
});

describe('Detalhes de uma comanda', () => {
  const api = { buscar: vi.fn() }; let id: string;
  beforeEach(() => {
    vi.resetAllMocks(); id = '9'; api.buscar.mockReturnValue(of(comanda));
    TestBed.configureTestingModule({ imports: [ComandaDetalhesComponent], providers: [provideRouter([]),
      { provide: ComandaService, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => id } } } }] });
  });
  it('consulta por id e usa o número operacional para extrato e pesagem', () => {
    const f = TestBed.createComponent(ComandaDetalhesComponent); f.detectChanges();
    expect(api.buscar).toHaveBeenCalledWith(9);
    expect(f.nativeElement.querySelector('a[href="/comandas/42/extrato"]')).not.toBeNull();
    expect(f.nativeElement.querySelector('a[href="/pesagem?numero=42"]')).not.toBeNull();
    f.componentInstance.comanda.set({ ...comanda, status: 'BLOQUEADA' }); f.detectChanges();
    expect(f.nativeElement.querySelector('a[href^="/pesagem"]')).toBeNull();
  });
  it.each(['0','-1','abc','1.5','9007199254740992'])('recusa id inválido %s', valor => {
    id = valor; const c = TestBed.createComponent(ComandaDetalhesComponent).componentInstance;
    expect(api.buscar).not.toHaveBeenCalled(); expect(c.erro()).not.toBe('');
  });
  it('permite recuperar falha e impede consultas paralelas', () => {
    api.buscar.mockReturnValueOnce(throwError(() => new Error()));
    const c = TestBed.createComponent(ComandaDetalhesComponent).componentInstance; expect(c.comanda()).toBeNull(); expect(c.erro()).not.toBe('');
    const resposta = new Subject<Comanda>(); api.buscar.mockReturnValue(resposta);
    c.carregar(); c.carregar(); expect(api.buscar).toHaveBeenCalledTimes(2);
    resposta.next(comanda); expect(c.erro()).toBe(''); expect(c.carregando()).toBe(false);
  });
});

describe('Atalhos de produtos para o estoque', () => {
  it('aplica o código do link ao filtro da primeira consulta', () => {
    const api = { listar: vi.fn(() => of({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0 })) };
    TestBed.configureTestingModule({ imports: [EstoqueComponent], providers: [provideRouter([]),
      { provide: EstoqueService, useValue: api }, { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: new Map([['filtro','00123']]) } } }] });
    const c = TestBed.createComponent(EstoqueComponent).componentInstance;
    expect(c.filtros.controls.filtro.value).toBe('00123'); expect(api.listar).toHaveBeenCalledWith('00123',false,'',0);
  });
});

describe('Contratos HTTP das consultas adicionadas', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('consulta código como parâmetro e comanda pelo id', () => {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(ProdutoService).buscarPorCodigoBarras('00123/45').subscribe();
    const codigo = http.expectOne(r => r.url === environment.apiUrl + '/produtos/codigo-barras');
    expect(codigo.request.method).toBe('GET'); expect(codigo.request.params.get('codigo')).toBe('00123/45'); codigo.flush(produto);
    TestBed.inject(ComandaService).buscar(9).subscribe();
    const detalhe = http.expectOne(environment.apiUrl + '/comandas/9'); expect(detalhe.request.method).toBe('GET'); detalhe.flush(comanda);
  });
});

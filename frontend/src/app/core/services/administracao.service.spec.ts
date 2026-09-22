import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { UsuarioCadastro } from '../models/administracao.model';
import { ParametroService } from './parametro.service';
import { UsuarioService } from './usuario.service';

describe('Serviços de administração', () => {
  let http: HttpTestingController;
  let usuarios: UsuarioService;
  let parametros: ParametroService;
  const cadastro: UsuarioCadastro = { nome: 'Operador', email: 'operador@example.invalid', senha: 'Senha-Teste@123', perfis: ['ROLE_CAIXA'] };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    usuarios = TestBed.inject(UsuarioService);
    parametros = TestBed.inject(ParametroService);
  });
  afterEach(() => http.verify());

  it('deve enviar paginação e filtro como parâmetros HTTP', () => {
    usuarios.listar('Nome & e-mail', 2, 10).subscribe();
    const req = http.expectOne(r => r.url === `${environment.apiUrl}/usuarios`);
    expect(req.request.params.get('filtro')).toBe('Nome & e-mail');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');
    req.flush({ content: [], totalElements: 0, totalPages: 0, number: 2, size: 10 });
    usuarios.listar().subscribe();
    const padrao = http.expectOne(r => r.url === `${environment.apiUrl}/usuarios`);
    expect(padrao.request.params.get('size')).toBe('20');
    expect(padrao.request.params.get('page')).toBe('0');
    padrao.flush({ content: [] });
  });

  it('deve consultar, cadastrar, editar e alterar status nos endpoints corretos', () => {
    usuarios.buscar(7).subscribe();
    const get = http.expectOne(`${environment.apiUrl}/usuarios/7`);
    expect(get.request.method).toBe('GET'); get.flush({ id: 7 });
    usuarios.criar(cadastro).subscribe();
    const post = http.expectOne(`${environment.apiUrl}/usuarios`);
    expect(post.request.method).toBe('POST'); expect(post.request.body).toEqual(cadastro); post.flush({ id: 7 });
    const edicao = { nome: 'Outro nome', email: cadastro.email, perfis: cadastro.perfis };
    usuarios.atualizar(7, edicao).subscribe();
    const put = http.expectOne(`${environment.apiUrl}/usuarios/7`);
    expect(put.request.method).toBe('PUT'); expect(put.request.body).toEqual(edicao); put.flush({ id: 7 });
    usuarios.alterarAtivo(7, false).subscribe();
    const patch = http.expectOne(`${environment.apiUrl}/usuarios/7/ativo`);
    expect(patch.request.method).toBe('PATCH'); expect(patch.request.body).toEqual({ ativo: false }); patch.flush({ id: 7, ativo: false });
  });

  it('deve consultar e salvar preço como decimal sem enviar responsável', () => {
    parametros.buscarPrecoKg().subscribe();
    const get = http.expectOne(`${environment.apiUrl}/parametros/preco-kg`);
    expect(get.request.method).toBe('GET'); get.flush({ valor: 59.9 });
    parametros.atualizarPrecoKg('99999999.99').subscribe();
    const put = http.expectOne(`${environment.apiUrl}/parametros/preco-kg`);
    expect(put.request.method).toBe('PUT'); expect(put.request.body).toEqual({ valor: '99999999.99' }); put.flush({ valor: 99999999.99 });
  });
});

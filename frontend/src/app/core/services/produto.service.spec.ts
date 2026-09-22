import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ProdutoService } from './produto.service';

describe('ProdutoService', () => {
  let service: ProdutoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProdutoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve listar produtos com filtros e categorias', () => {
    service.listar('café', 3, 2, 10).subscribe();
    const produtos = http.expectOne(r => r.url === `${environment.apiUrl}/produtos`);
    expect(produtos.request.params.get('filtro')).toBe('café');
    expect(produtos.request.params.get('categoriaId')).toBe('3');
    expect(produtos.request.params.get('page')).toBe('2');
    expect(produtos.request.params.get('size')).toBe('10');
    produtos.flush({ content: [] });

    service.listarCategorias().subscribe();
    const categorias = http.expectOne(`${environment.apiUrl}/categorias`);
    expect(categorias.request.method).toBe('GET');
    categorias.flush([]);
  });

  it('deve consultar e alterar produtos nos endpoints corretos', () => {
    service.buscar(7).subscribe();
    const get = http.expectOne(`${environment.apiUrl}/produtos/7`);
    expect(get.request.method).toBe('GET'); get.flush({ id: 7 });
    const dados = { codigoBarras: '001', nome: 'Café', preco: '12.90', categoriaId: 3 };
    service.criar(dados).subscribe();
    const post = http.expectOne(`${environment.apiUrl}/produtos`);
    expect(post.request.method).toBe('POST'); expect(post.request.body).toEqual(dados); post.flush({ id: 7 });
    service.atualizar(7, dados).subscribe();
    const put = http.expectOne(`${environment.apiUrl}/produtos/7`);
    expect(put.request.method).toBe('PUT'); expect(put.request.body).toEqual(dados); put.flush({ id: 7 });
    service.inativar(7).subscribe();
    const del = http.expectOne(`${environment.apiUrl}/produtos/7`);
    expect(del.request.method).toBe('DELETE'); del.flush(null);
  });
});

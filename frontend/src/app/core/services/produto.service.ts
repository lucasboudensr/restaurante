import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Categoria, PaginaProdutos, Produto, ProdutoDados } from '../models/produto.model';

@Injectable({ providedIn: 'root' })
export class ProdutoService {
  private readonly http = inject(HttpClient);
  private readonly produtosUrl = `${environment.apiUrl}/produtos`;
  private readonly categoriasUrl = `${environment.apiUrl}/categorias`;

  listar(filtro = '', categoriaId?: number, page = 0, size = 20) {
    let params = new HttpParams().set('filtro', filtro).set('page', page).set('size', size);
    if (categoriaId !== undefined) params = params.set('categoriaId', categoriaId);
    return this.http.get<PaginaProdutos>(this.produtosUrl, { params });
  }

  listarCategorias() {
    return this.http.get<Categoria[]>(this.categoriasUrl);
  }

  buscar(id: number) {
    return this.http.get<Produto>(`${this.produtosUrl}/${id}`);
  }

  buscarPorCodigoBarras(codigo: string) {
    return this.http.get<Produto>(`${this.produtosUrl}/codigo-barras`, { params: { codigo } });
  }

  criar(produto: ProdutoDados) {
    return this.http.post<Produto>(this.produtosUrl, produto);
  }

  atualizar(id: number, produto: ProdutoDados) {
    return this.http.put<Produto>(`${this.produtosUrl}/${id}`, produto);
  }

  inativar(id: number) {
    return this.http.delete<void>(`${this.produtosUrl}/${id}`);
  }
}

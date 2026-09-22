import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ExtratoEstoque, Movimentacao, MovimentacaoDados, PaginaEstoque, PosicaoEstoque } from '../models/estoque.model';
@Injectable({ providedIn: 'root' })
export class EstoqueService {
 private readonly http = inject(HttpClient);
 private readonly url = environment.apiUrl + '/estoque';
 listar(filtro = '', baixo = false, ativo = '', page = 0) {
  let params = new HttpParams().set('filtro', filtro).set('baixo', baixo).set('page', page);
  if (ativo !== '') params = params.set('ativo', ativo);
  return this.http.get<PaginaEstoque>(this.url, { params });
 }
 extrato(id: number, page = 0) { return this.http.get<ExtratoEstoque>(this.url + '/' + id + '/extrato', { params: { page } }); }
 movimentar(id: number, dados: MovimentacaoDados) { return this.http.post<Movimentacao>(this.url + '/' + id + '/movimentacoes', dados); }
 minimo(id: number, estoqueMinimo: number) { return this.http.put<PosicaoEstoque>(this.url + '/' + id + '/minimo', { estoqueMinimo }); }
}

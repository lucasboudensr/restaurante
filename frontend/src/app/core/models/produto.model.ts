import { Pagina } from './administracao.model';

export interface Categoria {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface Produto {
  id: number;
  codigoBarras: string;
  nome: string;
  preco: number;
  categoria: Categoria;
  ativo: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export interface ProdutoDados {
  codigoBarras: string;
  nome: string;
  preco: string;
  categoriaId: number;
}

export type PaginaProdutos = Pagina<Produto>;

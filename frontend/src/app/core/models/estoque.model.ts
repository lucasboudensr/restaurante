import { Pagina } from './administracao.model';
export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE_ENTRADA' | 'AJUSTE_SAIDA';
export interface PosicaoEstoque { produtoId: number; nome: string; codigoBarras: string; ativo: boolean; saldo: number; estoqueMinimo: number; baixoEstoque: boolean; }
export interface MovimentacaoDados { chave: string; tipo: TipoMovimentacao; quantidade: number; justificativa: string; }
export interface Movimentacao extends MovimentacaoDados { id: number; produtoId: number; saldoAnterior: number; saldoPosterior: number; data: string; usuarioId: number; responsavel: string; }
export type PaginaEstoque = Pagina<PosicaoEstoque>;
export type ExtratoEstoque = Pagina<Movimentacao>;

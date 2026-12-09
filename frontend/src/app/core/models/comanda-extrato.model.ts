import { Comanda } from './comanda.model';
export interface ItemComanda {
  id: number; tipo: 'PESO' | 'UNITARIO'; status: 'ATIVO' | 'CANCELADO';
  descricao: string; produtoId: number | null; quantidade: number | null; pesoEmGramas: number | null;
  precoUnitario: string | null; precoKg: string | null; valor: string;
  dataLancamento: string; dataCancelamento: string | null; justificativa: string | null;
  movimentoVendaId: number | null; movimentoEstornoId: number | null;
}
export interface ComandaExtrato {
  comanda: Comanda; itens: ItemComanda[]; subtotalPeso: string; subtotalUnitarios: string; total: string;
}
export interface ItemUnitarioRequest { codigoBarras: string; quantidade: number; chaveIdempotencia: string; }

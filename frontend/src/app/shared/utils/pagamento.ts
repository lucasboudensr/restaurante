export const FORMAS_PAGAMENTO = [
  { valor: 'DINHEIRO', rotulo: 'Dinheiro' },
  { valor: 'PIX', rotulo: 'Pix' },
  { valor: 'CARTAO_CREDITO', rotulo: 'Cartão de crédito' },
  { valor: 'CARTAO_DEBITO', rotulo: 'Cartão de débito' }
] as const;

export function rotuloPagamento(forma: string): string {
  return FORMAS_PAGAMENTO.find(f => f.valor === forma)?.rotulo ?? forma;
}

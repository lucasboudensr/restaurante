-- Uso encerrado sem venda: os itens cancelados ficam no historico, fora do extrato do proximo uso.
ALTER TABLE tb_item_comanda
 ADD COLUMN data_encerramento TIMESTAMP WITH TIME ZONE,
 ADD CONSTRAINT ck_item_encerramento CHECK (
  data_encerramento IS NULL OR (status = 'CANCELADO' AND venda_id IS NULL));

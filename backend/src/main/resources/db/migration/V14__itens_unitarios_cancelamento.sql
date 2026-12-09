ALTER TABLE tb_item_comanda
 ADD COLUMN produto_id BIGINT REFERENCES tb_produto(id),
 ADD COLUMN codigo_barras VARCHAR(50),
 ADD COLUMN descricao VARCHAR(150),
 ADD COLUMN quantidade INTEGER,
 ADD COLUMN preco_unitario NUMERIC(10,2),
 ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO','CANCELADO')),
 ADD COLUMN data_cancelamento TIMESTAMP WITH TIME ZONE,
 ADD COLUMN operador_cancelamento VARCHAR(254),
 ADD COLUMN justificativa VARCHAR(500),
 ADD COLUMN movimento_venda_id BIGINT UNIQUE REFERENCES tb_movimentacao_estoque(id),
 ADD COLUMN movimento_estorno_id BIGINT UNIQUE REFERENCES tb_movimentacao_estoque(id),
 ADD CONSTRAINT ck_item_unitario CHECK (
  (tipo='PESO' AND produto_id IS NULL AND quantidade IS NULL AND preco_unitario IS NULL
   AND movimento_venda_id IS NULL AND movimento_estorno_id IS NULL)
  OR (tipo='UNITARIO' AND produto_id IS NOT NULL AND descricao IS NOT NULL AND codigo_barras IS NOT NULL
   AND quantidade IS NOT NULL AND quantidade>0 AND preco_unitario IS NOT NULL
   AND preco_unitario>=0 AND preco_unitario<>'NaN'::NUMERIC
   AND valor=quantidade::NUMERIC*preco_unitario AND movimento_venda_id IS NOT NULL)),
 ADD CONSTRAINT ck_item_cancelamento CHECK (
  (status='ATIVO' AND data_cancelamento IS NULL AND operador_cancelamento IS NULL
   AND justificativa IS NULL AND movimento_estorno_id IS NULL)
  OR (status='CANCELADO' AND data_cancelamento IS NOT NULL AND operador_cancelamento IS NOT NULL
   AND justificativa IS NOT NULL AND BTRIM(justificativa)<>''
   AND (tipo='PESO' OR movimento_estorno_id IS NOT NULL)));
CREATE INDEX ix_item_comanda_status_data ON tb_item_comanda(comanda_id,status,data_lancamento,id);
CREATE INDEX ix_item_produto ON tb_item_comanda(produto_id) WHERE produto_id IS NOT NULL;

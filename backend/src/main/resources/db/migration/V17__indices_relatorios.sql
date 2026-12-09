CREATE INDEX ix_venda_data_finalizacao ON tb_venda(data_finalizacao);
CREATE INDEX ix_item_venda_ativo_tipo ON tb_item_comanda(venda_id, tipo) WHERE status = 'ATIVO';

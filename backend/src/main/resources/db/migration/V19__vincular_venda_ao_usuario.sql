-- O e-mail do operador continua como registro historico; a posse da venda passa a usar a conta.
ALTER TABLE tb_venda ADD COLUMN operador_id BIGINT REFERENCES tb_usuario(id);
CREATE INDEX ix_venda_operador ON tb_venda(operador_id, data_finalizacao DESC, id DESC);
-- Vendas sem conta correspondente permanecem visiveis apenas para ADMIN e GERENTE.
UPDATE tb_venda v SET operador_id = u.id
  FROM tb_usuario u
 WHERE LOWER(u.email) = LOWER(v.operador) AND u.data_criacao <= v.data_finalizacao;

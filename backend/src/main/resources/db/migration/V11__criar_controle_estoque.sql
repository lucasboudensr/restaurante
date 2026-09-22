ALTER TABLE tb_produto
 ADD COLUMN saldo INTEGER NOT NULL DEFAULT 0 CHECK (saldo >= 0),
 ADD COLUMN estoque_minimo INTEGER NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0);
CREATE TABLE tb_movimentacao_estoque (
 id BIGSERIAL PRIMARY KEY,
 produto_id BIGINT NOT NULL REFERENCES tb_produto(id),
 usuario_id BIGINT NOT NULL REFERENCES tb_usuario(id),
 chave UUID NOT NULL UNIQUE,
 tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('ENTRADA','SAIDA','AJUSTE_ENTRADA','AJUSTE_SAIDA')),
 quantidade INTEGER NOT NULL CHECK (quantidade > 0),
 saldo_anterior INTEGER NOT NULL CHECK (saldo_anterior >= 0),
 saldo_posterior INTEGER NOT NULL CHECK (saldo_posterior >= 0),
 data TIMESTAMP WITH TIME ZONE NOT NULL,
 justificativa VARCHAR(500) NOT NULL,
 CHECK (tipo NOT IN ('AJUSTE_ENTRADA','AJUSTE_SAIDA') OR BTRIM(justificativa) <> ''),
 CHECK (saldo_posterior::BIGINT = saldo_anterior::BIGINT + CASE WHEN tipo IN ('ENTRADA','AJUSTE_ENTRADA') THEN quantidade::BIGINT ELSE -quantidade::BIGINT END)
);
CREATE INDEX idx_movimentacao_produto_data ON tb_movimentacao_estoque(produto_id, data, id);
CREATE INDEX idx_movimentacao_usuario ON tb_movimentacao_estoque(usuario_id);

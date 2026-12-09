CREATE TABLE tb_item_comanda (
    id BIGSERIAL PRIMARY KEY,
    comanda_id BIGINT NOT NULL REFERENCES tb_comanda(id),
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('PESO', 'UNITARIO')),
    peso_em_gramas INTEGER,
    preco_kg NUMERIC(10,2),
    valor NUMERIC(20,2) NOT NULL CHECK (valor >= 0 AND valor <> 'NaN'::NUMERIC),
    chave_idempotencia UUID NOT NULL UNIQUE,
    operador VARCHAR(254) NOT NULL,
    data_lancamento TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_item_peso CHECK (
        (tipo = 'PESO' AND peso_em_gramas IS NOT NULL AND peso_em_gramas > 0
         AND preco_kg IS NOT NULL AND preco_kg > 0 AND preco_kg <> 'NaN'::NUMERIC
         AND valor = ROUND(peso_em_gramas::NUMERIC / 1000 * preco_kg, 2))
        OR (tipo = 'UNITARIO' AND peso_em_gramas IS NULL AND preco_kg IS NULL))
);
CREATE INDEX ix_item_comanda ON tb_item_comanda(comanda_id);

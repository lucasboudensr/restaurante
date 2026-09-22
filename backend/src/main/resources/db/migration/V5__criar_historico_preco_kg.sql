CREATE TABLE tb_historico_preco_kg (
    id BIGSERIAL PRIMARY KEY,
    valor_anterior NUMERIC(10, 2) NOT NULL,
    novo_valor NUMERIC(10, 2) NOT NULL,
    data_alteracao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_id BIGINT NOT NULL,
    CONSTRAINT ck_historico_preco_kg_valor_anterior
        CHECK (valor_anterior > 0 AND valor_anterior <> 'NaN'::NUMERIC),
    CONSTRAINT ck_historico_preco_kg_novo_valor
        CHECK (novo_valor > 0 AND novo_valor <> 'NaN'::NUMERIC),
    CONSTRAINT fk_historico_preco_kg_usuario
        FOREIGN KEY (usuario_id) REFERENCES tb_usuario(id)
);

CREATE INDEX idx_historico_preco_kg_data_alteracao
    ON tb_historico_preco_kg (data_alteracao, id);

CREATE INDEX idx_historico_preco_kg_usuario
    ON tb_historico_preco_kg (usuario_id);

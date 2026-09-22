CREATE TABLE tb_parametro_sistema (
    id BIGSERIAL PRIMARY KEY,
    chave VARCHAR(100) NOT NULL UNIQUE,
    valor NUMERIC(10, 2) NOT NULL,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_criacao_id BIGINT,
    usuario_atualizacao_id BIGINT,
    CONSTRAINT ck_parametro_sistema_chave CHECK (BTRIM(chave) <> ''),
    CONSTRAINT ck_parametro_sistema_preco_kg CHECK (
        chave <> 'PRECO_KG_REFEICAO' OR (valor > 0 AND valor <> 'NaN'::NUMERIC)
    ),
    CONSTRAINT fk_parametro_sistema_usuario_criacao
        FOREIGN KEY (usuario_criacao_id) REFERENCES tb_usuario(id),
    CONSTRAINT fk_parametro_sistema_usuario_atualizacao
        FOREIGN KEY (usuario_atualizacao_id) REFERENCES tb_usuario(id)
);

-- O seed e criado pelo sistema, sem usuario responsavel.
-- A aplicacao deve preencher data_atualizacao e usuario_atualizacao_id ao alterar.
INSERT INTO tb_parametro_sistema (chave, valor)
VALUES ('PRECO_KG_REFEICAO', 59.90);

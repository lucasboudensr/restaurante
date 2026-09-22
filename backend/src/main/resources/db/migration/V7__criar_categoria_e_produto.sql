CREATE TABLE tb_categoria (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_criacao_id BIGINT,
    usuario_atualizacao_id BIGINT,
    CONSTRAINT ck_categoria_nome CHECK (BTRIM(nome) <> ''),
    CONSTRAINT fk_categoria_usuario_criacao
        FOREIGN KEY (usuario_criacao_id) REFERENCES tb_usuario(id),
    CONSTRAINT fk_categoria_usuario_atualizacao
        FOREIGN KEY (usuario_atualizacao_id) REFERENCES tb_usuario(id)
);

CREATE UNIQUE INDEX uk_categoria_nome_ignore_case ON tb_categoria (LOWER(BTRIM(nome)));

CREATE TABLE tb_produto (
    id BIGSERIAL PRIMARY KEY,
    codigo_barras VARCHAR(50) NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    preco NUMERIC(10, 2) NOT NULL,
    categoria_id BIGINT NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_criacao_id BIGINT,
    usuario_atualizacao_id BIGINT,
    CONSTRAINT ck_produto_codigo_barras
        CHECK (BTRIM(codigo_barras) <> '' AND codigo_barras = BTRIM(codigo_barras)),
    CONSTRAINT ck_produto_nome CHECK (BTRIM(nome) <> ''),
    CONSTRAINT ck_produto_preco CHECK (preco > 0 AND preco <> 'NaN'::NUMERIC),
    CONSTRAINT fk_produto_categoria
        FOREIGN KEY (categoria_id) REFERENCES tb_categoria(id),
    CONSTRAINT fk_produto_usuario_criacao
        FOREIGN KEY (usuario_criacao_id) REFERENCES tb_usuario(id),
    CONSTRAINT fk_produto_usuario_atualizacao
        FOREIGN KEY (usuario_atualizacao_id) REFERENCES tb_usuario(id)
);

-- A unicidade de codigo_barras ja fornece indice para a busca por leitura.
CREATE INDEX idx_produto_categoria ON tb_produto (categoria_id);

-- Registros de sistema podem ter usuarios de auditoria nulos.
-- A aplicacao deve preencher data_atualizacao e usuario_atualizacao_id nas alteracoes.

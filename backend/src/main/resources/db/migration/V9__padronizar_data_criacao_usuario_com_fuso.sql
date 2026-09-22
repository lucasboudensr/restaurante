-- Valores legados eram armazenados sem fuso; o sistema os tratava como UTC.
ALTER TABLE tb_usuario
    ALTER COLUMN data_criacao TYPE TIMESTAMP WITH TIME ZONE
    USING data_criacao AT TIME ZONE 'UTC';

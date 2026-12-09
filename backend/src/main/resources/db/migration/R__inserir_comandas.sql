INSERT INTO tb_comanda (numero)
SELECT generate_series(1, 100)
ON CONFLICT (numero) DO NOTHING;

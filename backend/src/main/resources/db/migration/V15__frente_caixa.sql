CREATE TABLE tb_venda (
 id BIGSERIAL PRIMARY KEY, comanda_id BIGINT NOT NULL REFERENCES tb_comanda(id),
 chave_idempotencia UUID NOT NULL UNIQUE, operador VARCHAR(254) NOT NULL,
 data_finalizacao TIMESTAMPTZ NOT NULL, versao_comanda BIGINT NOT NULL CHECK(versao_comanda >= 0),
 total NUMERIC(20,2) NOT NULL CHECK(total > 0 AND total <> 'NaN'::NUMERIC),
 total_pago NUMERIC(20,2) NOT NULL CHECK(total_pago >= total AND total_pago <> 'NaN'::NUMERIC),
 troco NUMERIC(20,2) NOT NULL CHECK(troco >= 0 AND troco = total_pago-total)
);
CREATE INDEX ix_venda_comanda ON tb_venda(comanda_id);
CREATE TABLE tb_pagamento_venda (
 id BIGSERIAL PRIMARY KEY, venda_id BIGINT NOT NULL REFERENCES tb_venda(id),
 forma VARCHAR(20) NOT NULL CHECK(forma IN ('DINHEIRO','PIX','CARTAO_CREDITO','CARTAO_DEBITO')),
 valor NUMERIC(20,2) NOT NULL CHECK(valor > 0 AND valor <> 'NaN'::NUMERIC)
);
CREATE INDEX ix_pagamento_venda ON tb_pagamento_venda(venda_id);
ALTER TABLE tb_item_comanda ADD COLUMN venda_id BIGINT REFERENCES tb_venda(id);
CREATE INDEX ix_item_venda ON tb_item_comanda(venda_id);
-- Valida??o diferida permite inserir venda e pagamentos na mesma transa??o.
CREATE FUNCTION validar_pagamentos_venda() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE alvo BIGINT; v tb_venda; pago NUMERIC; dinheiro NUMERIC;
BEGIN
 IF TG_TABLE_NAME = 'tb_venda' THEN alvo := NEW.id;
 ELSIF TG_OP = 'DELETE' THEN alvo := OLD.venda_id;
 ELSE alvo := NEW.venda_id; END IF;
 SELECT * INTO v FROM tb_venda WHERE id=alvo;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT COALESCE(SUM(valor),0), COALESCE(SUM(valor) FILTER(WHERE forma='DINHEIRO'),0)
 INTO pago,dinheiro FROM tb_pagamento_venda WHERE venda_id=alvo;
 IF pago <> v.total_pago OR v.troco > dinheiro THEN
 RAISE EXCEPTION 'Pagamentos inconsistentes' USING ERRCODE='23514'; END IF;
 IF TG_TABLE_NAME='tb_pagamento_venda' AND TG_OP='UPDATE' AND OLD.venda_id<>NEW.venda_id THEN
 RAISE EXCEPTION 'Vinculo de pagamento imutavel' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER ck_venda_pagamentos AFTER INSERT OR UPDATE ON tb_venda
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION validar_pagamentos_venda();
CREATE CONSTRAINT TRIGGER ck_pagamentos_venda AFTER INSERT OR UPDATE OR DELETE ON tb_pagamento_venda
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION validar_pagamentos_venda();

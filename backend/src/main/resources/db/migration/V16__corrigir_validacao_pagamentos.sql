CREATE OR REPLACE FUNCTION validar_pagamentos_venda() RETURNS TRIGGER LANGUAGE plpgsql AS $$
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
 IF TG_TABLE_NAME='tb_pagamento_venda' AND TG_OP='UPDATE' THEN
 IF OLD.venda_id<>NEW.venda_id THEN
 RAISE EXCEPTION 'Vinculo de pagamento imutavel' USING ERRCODE='23514'; END IF; END IF;
 RETURN NULL;
END $$;

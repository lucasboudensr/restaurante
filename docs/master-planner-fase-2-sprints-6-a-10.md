> Documento histórico de planejamento: os status abaixo são da época. O estado atual está no [README](../README.md) e na [revisão de 08/12/2026](revisao-geral-2026-12-08.md).

# 📋 MASTER PLANNER - FASE 2: OPERAÇÃO (COMERCIAL / FRONT OFFICE)
> **Escopo:** Sprints 6 a 10  
> **Objetivo:** Processamento de vendas, atendimento em tempo real (pesagem, itens unitários), controle de caixa, emissão de comprovantes e relatórios estratégicos.


> Estado em 18/10/2026: comandas e pesagem por peso estão implementadas.
> Esta entrega segue a solicitação Sprint 6 / US06 para pesagem; a numeração
> histórica das etapas abaixo foi preservada. Itens unitários em comandas,
> pagamento, comprovantes e relatórios permanecem planejados.
> Consulte a [validação funcional](validacao-funcional.md) e as
> [correções de segurança](seguranca-dependencias.md).

---

## 🎯 Visão Geral da Fase 2
A Fase Comercial (Frente de Loja) representa o ponto de contato do software com o cliente em tempo real[cite: 7]. Cuida da jornada completa: abertura da comanda, lançamento de itens, liquidação no PDV, baixa automática de estoque e geração de inteligência de negócios[cite: 6, 7].

---

## 🚀 Planejamento das Sprints

### 📍 Sprint 6: Gestão das Comandas
* **História de Usuário:** `US05` / `US06`[cite: 8, 9]
* **Módulo / Entregável:** Gestão das Comandas[cite: 6]
* **Objetivo Prático:** Abrir, consultar e administrar o ciclo de vida das comandas numeradas (1 a 100) com status `LIVRE`, `EM_USO` e `BLOQUEADA`[cite: 6, 8].
* **Ator / Usuário:** Atendente / Garçom / Operador[cite: 6, 8]
* **Impacto no Banco de Dados:** Criação da tabela `tb_comanda` (com controle de versão `@Version` para evitar concorrência)[cite: 6, 8].
* **Status:** `IMPLEMENTADO - ACEITE HUMANO PENDENTE`[cite: 6]

---

### 📍 Sprint 7: Estação de Pesagem
* **História de Usuário:** `US06`[cite: 9]
* **Módulo / Entregável:** Estação de Pesagem[cite: 6, 9]
* **Objetivo Prático:** Lançar o peso em gramas do buffet, calcular o valor em `BigDecimal` com base no preço/kg vigente e vincular à comanda[cite: 6, 9].
* **Ator / Usuário:** Operador da Balança[cite: 6, 9]
* **Impacto no Banco de Dados:** Criação/Ajuste da tabela `tb_item_comanda` vinculando o produto por peso[cite: 6, 9].
* **Status:** `IMPLEMENTADO - ACEITE HUMANO PENDENTE`[cite: 6]

---

### 📍 Sprint 8: Itens Unitários e Extrato da Comanda
* **História de Usuário:** `US07`[cite: 10]
* **Módulo / Entregável:** Itens Unitários e Extrato da Comanda[cite: 6, 10]
* **Objetivo Prático:** Adicionar bebidas/extras à comanda, consultar extrato detalhado e realizar cancelamentos com movimentação/estorno automático no estoque[cite: 6, 10].
* **Ator / Usuário:** Atendente / Caixa[cite: 6, 10]
* **Impacto no Banco de Dados:** Adiciona produtos unitários a `tb_item_comanda` e realiza baixa/estorno na tabela `estoques`[cite: 6, 10].
* **Status:** `PLANEJADO`[cite: 6]

---

### 📍 Sprint 9: Frente de Caixa (PDV)
* **História de Usuário:** `US08`[cite: 11]
* **Módulo / Entregável:** Frente de Caixa (PDV)[cite: 6, 11]
* **Objetivo Prático:** Consultar extrato, registrar uma ou múltiplas formas de pagamento (Pix, Cartão, Dinheiro), calcular troco e liberar a comanda para o estado `LIVRE`[cite: 6, 11].
* **Ator / Usuário:** Operador de Caixa[cite: 6, 11]
* **Impacto no Banco de Dados:** Criação das tabelas `tb_venda` e `tb_pagamento_venda`, alterando status da comanda para `Paga` e efetivando baixas[cite: 6, 11].
* **Status:** `PLANEJADO`[cite: 6]

---

### 📍 Sprint 10: Comprovantes e Relatórios Gerenciais
* **História de Usuário:** `US09` & `US10`[cite: 12, 13]
* **Módulo / Entregável:** Comprovantes (PDF/DOCX) e Dashboard Gerencial[cite: 6, 12, 13]
* **Objetivo Prático:** 
  1. Emissão de cupons não fiscais em PDF (OpenPDF) e DOCX (Apache POI)[cite: 6, 12].
  2. Consolidação de KPIs (faturamento, ticket médio, quilos vendidos, ranking de vendas e evolução temporal)[cite: 13].
* **Ator / Usuário:** Operador de Caixa / Gestor / Administrador[cite: 6, 12, 13]
* **Impacto no Banco de Dados:** Leitura analítica unificada cruzando dados de vendas, itens e estoques[cite: 6, 13].
* **Status:** `PLANEJADO`[cite: 6]

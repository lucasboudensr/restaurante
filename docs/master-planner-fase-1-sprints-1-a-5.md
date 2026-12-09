> Documento histórico de planejamento: os status abaixo são da época. O estado atual está no [README](../README.md) e na [revisão de 08/12/2026](revisao-geral-2026-12-08.md).

# 📋 MASTER PLANNER - FASE 1: RETAGUARDA (BACKOFFICE)
> **Escopo:** Sprints 1 a 5  
> **Objetivo:** Construção da base administrativa, regras de negócio, dados fundamentais e gestão preditiva de estoque.

---

## 🎯 Visão Geral da Fase 1
O Backoffice representa a fundação estrutural do software[cite: 2]. Utilizado exclusivamente pela administração, gerência e equipe de estoque, tem como objetivo alimentar o banco de dados com usuários, categorias, produtos e níveis de estoque[cite: 2].

---

## 🚀 Planejamento das Sprints

### 📍 Sprint 1: Cadastro de Usuários
* **Módulo / Entregável:** Cadastro de Usuários[cite: 1]
* **Objetivo Prático:** Controlar o acesso ao sistema por níveis de permissão (Admin, Balança, Caixa)[cite: 1, 3].
* **Ator / Usuário:** Administrador[cite: 1, 3]
* **Impacto no Banco de Dados:** Criação da tabela `usuarios`[cite: 1].
* **Caso de Uso:** `UC01` - Cadastrar Novo Usuário do Sistema[cite: 3].
* **Status:** `CONCLUÍDO`[cite: 1]

---

### 📍 Sprint 2: Cadastro de Categorias
* **Módulo / Entregável:** Cadastro de Categorias[cite: 1]
* **Objetivo Prático:** Organizar a estrutura do cardápio e insumos da casa (ex: Bebidas, Sobremesas, Buffet)[cite: 1, 3].
* **Ator / Usuário:** Gerente[cite: 1, 3]
* **Impacto no Banco de Dados:** Criação da tabela `categorias`[cite: 1].
* **Caso de Uso:** `UC02` - Cadastrar Categoria de Produtos[cite: 3].
* **Status:** `CONCLUÍDO`[cite: 1]

---

### 📍 Sprint 3: Cadastro de Produtos
* **Módulo / Entregável:** Cadastro de Produtos[cite: 1]
* **Objetivo Prático:** Registrar os itens comercializados, seus preços e unidade de medida (KG ou Unidade)[cite: 1, 4].
* **Ator / Usuário:** Gerente[cite: 1, 4]
* **Impacto no Banco de Dados:** Criação da tabela `produtos`[cite: 1].
* **Caso de Uso:** `UC03` - Cadastrar Produto e Preço[cite: 4].
* **Status:** `CONCLUÍDO`[cite: 1]

---

### 📍 Sprint 4: Criação e Configuração de Estoque
* **Módulo / Entregável:** Criação e Configuração de Estoque[cite: 1]
* **Objetivo Prático:** Controlar quantidades físicas e definir gatilhos de estoque mínimo[cite: 1, 4].
* **Ator / Usuário:** Estoquista / Gerente[cite: 1, 4]
* **Impacto no Banco de Dados:** Criação da tabela `estoques`, vinculada à tabela `produtos`[cite: 1, 4].
* **Caso de Uso:** `UC04` - Configurar Quantidade e Estoque Mínimo do Produto[cite: 4].
* **Status:** `CONCLUÍDO`[cite: 1]

---

### 📍 Sprint 5: Dashboard Simples (Backoffice)
* **Módulo / Entregável:** Dashboard Simples[cite: 1]
* **Objetivo Prático:** Monitorar visualmente itens ativos e emitir alertas de estoque crítico[cite: 1, 4].
* **Ator / Usuário:** Gerente / Comprador[cite: 1, 4]
* **Impacto no Banco de Dados:** Consumo e varredura das tabelas de produtos e estoques[cite: 1, 5].
* **Caso de Uso:** `UC05` - Monitorar Alertas de Estoque Baixo e Itens Críticos[cite: 4].
* **Status:** `CONCLUÍDO`[cite: 1]

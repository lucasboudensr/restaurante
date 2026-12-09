> Documento histórico de planejamento: os status abaixo são da época. O estado atual está no [README](../README.md) e na [revisão de 08/12/2026](revisao-geral-2026-12-08.md).

# 🍽️ Sistema de Gestão de Restaurante (ERP & PDV)

Este repositório contém o planejamento, desenvolvimento e arquitetura do Sistema de Gestão de Restaurante. O projeto é dividido em duas grandes fases operacionais: **Backoffice (Retaguarda)** e **Operação Comercial (Frente de Loja)**.

---

## 📌 Status das Sprints e Módulos

| Fase | Sprint | Módulo / Entregável | Objetivo Prático | Usuário/Tela | Impacto / Integração na Base de Dados | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **Fase 1** | **1** | Cadastro de Usuários | Controlar o acesso ao sistema por níveis de permissão | Administrador | Cria a tabela `usuarios` (Admin, Balança, Caixa) | `CONCLUÍDO` |
| | **2** | Cadastro de Categorias | Organizar a estrutura do cardápio e insumos | Gerente | Cria a tabela `categorias` (Bebidas, Sobremesas, Buffet) | `CONCLUÍDO` |
| | **3** | Cadastro de Produtos | Registrar os itens comercializados e seus preços | Gerente | Cria as tabelas `produtos` e `estoques` | `CONCLUÍDO` |
| | **4** | Configuração de Estoque | Controlar quantidades físicas e limites mínimos | Estoquista | Cria a tabela `estoques` vinculada aos produtos | `CONCLUÍDO` |
| | **5** | Dashboard Simples | Monitorar visualmente itens ativos e alertas de estoque crítico | Gerente | Consome dados de `produtos` e `estoques` | `CONCLUÍDO` |
| **Fase 2** | **6** | Gestão de Comandas | Abrir e controlar o fluxo de consumo do cliente | Atendente / Garçom | Cria a tabela `comandas` (Status: Aberta / Paga) | `EM PROGRESSO` |
| | **7** | Estação de Pesagem | Lançar o valor do prato pesado no buffet na conta do cliente | Operador da Balança | Cria `itens_comanda` vinculando o produto "Almoço Kg" à comanda | `EM PROGRESSO` |
| | **8** | Itens Unitários e Extrato | Adicionar bebidas/extras e visualizar consumo parcial | Atendente / Caixa | Adiciona produtos do tipo "Unidade" à tabela `itens_comanda` | `EM PROGRESSO` |
| | **9** | Frente de Caixa (PDV) | Processar pagamentos (Pix, Cartão, Dinheiro) e encerrar conta | Operador de Caixa | Altera status da comanda para `Paga` e dá baixa no estoque | `EM PROGRESSO` |
| | **10** | Comprovantes (PDF/DOCX) | Gerar cupom não fiscal e relatórios textuais de fechamento | Operador de Caixa | Lê os dados unificados de consumo e exporta os arquivos | `EM PROGRESSO` |

---

## 🏛️ Visão Geral da Arquitetura

### 🟢 Fase 1: Retaguarda (Backoffice)
Representa o "cérebro administrativo" do sistema (Sprints 1 a 5).
* **Operação de Bastidores:** Área restrita para administração, gerência e estoque.
* **Fundação de Dados:** Alimentação de entidades base (`usuarios`, `categorias`, `produtos` e `estoques`).
* **Prevenção e Logística:** Emissão de alertas preditivos para estoque crítico/baixo antes da abertura da loja.
* **Ponto de Conexão Único:** Serve como base de inventário central para a operação comercial.

### 🔵 Fase 2: Operação Comercial (Front Office / PDV)
Representa a "frente de loja" e motor financeiro do sistema (Sprints 6 a 11).
* **Operação em Tempo Real:** Focada no fluxo de atendimento em salão, balança e caixa.
* **Ciclo de Vida da Venda:** Abertura de atendimento, registro de consumo, liquidação financeira e entrega de comprovantes.
* **Baixa de Inventário:** Processamento do pagamento com atualização direta de estoque.
* **Inteligência de Negócios:** Cruzamento de vendas e faturamento com custos de mercadorias para relatórios gerenciais.

---

## 📄 Casos de Uso (Use Cases)

### 🔹 Sprint 1: Cadastro de Usuários
* **Caso de Uso:** `UC01 - Cadastrar Novo Usuário`
* **Ator Principal:** Administrador
* **Pré-condições:** Estar autenticado como Administrador.
* **Fluxo Principal:**
  1. Acessa a tela de Gerenciamento de Usuários e clica em **"Novo Usuário"**.
  2. Preenche Nome, E-mail, Senha e Perfil de Acesso (Admin, Balança ou Caixa).
  3. Clica em **"Salvar"**.
  4. O sistema valida os campos, criptografa a senha e armazena os dados.
* **Pós-condições:** Novo usuário habilitado para autenticação.

### 🔹 Sprint 2: Cadastro de Categorias
* **Caso de Uso:** `UC02 - Cadastrar Categoria de Produtos`
* **Ator Principal:** Gerente
* **Pré-condições:** Estar autenticado como Gerente.
* **Fluxo Principal:**
  1. Acessa o menu de Categorias e clica em **"Nova Categoria"**.
  2. Insere Nome da categoria (ex: *Bebidas*, *Sobremesas*, *Buffet*) e Descrição.
  3. Clica em **"Cadastrar"**.
  4. O sistema valida a unicidade do nome e armazena o registro.
* **Pós-condições:** Categoria disponível para vinculação de produtos.

### 🔹 Sprint 3: Cadastro de Produtos
* **Caso de Uso:** `UC03 - Cadastrar Produto e Preço`
* **Ator Principal:** Gerente
* **Pré-condições:** Existência de pelo menos uma Categoria cadastrada.
* **Fluxo Principal:**
  1. Acessa o menu de Produtos e seleciona **"Novo Produto"**.
  2. Preenche Nome, Preço de Venda, Categoria, Unidade de Medida (KG/Unidade) e Status.
  3. Clica em **"Salvar"**.
  4. O sistema valida os dados e registra o item.
* **Pós-condições:** Produto disponível para gerenciamento de estoque e vendas.

### 🔹 Sprint 4: Criação e Configuração de Estoque
* **Caso de Uso:** `UC04 - Configurar Quantidade e Estoque Mínimo`
* **Ator Principal:** Estoquista / Gerente
* **Pré-condições:** Produto cadastrado no banco de dados.
* **Fluxo Principal:**
  1. Acessa a listagem de estoque, localiza o produto e seleciona **"Configurar Estoque"**.
  2. Informa a Quantidade Atual e o Limite Mínimo (alerta).
  3. Confirma a operação.
  4. O sistema vincula o inventário ao ID do produto.
* **Pós-condições:** Saldo físico monitorado pelo sistema.

### 🔹 Sprint 5: Dashboard Simples (Backoffice)
* **Caso de Uso:** `UC05 - Monitorar Alertas de Estoque Baixo`
* **Ator Principal:** Gerente / Comprador
* **Pré-condições:** Existência de produtos cadastrados com quantidade igual ou menor ao limite mínimo.
* **Fluxo Principal:**
  1. Acessa a tela inicial do Backoffice.
  2. O sistema realiza a varredura nas tabelas de estoque e verifica limites.
  3. O sistema exibe o total de produtos ativos e sinaliza a lista de **Itens Críticos**.
* **Pós-condições:** Visualização de insumos com necessidade de reposição.

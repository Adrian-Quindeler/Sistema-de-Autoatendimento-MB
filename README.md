# 🧾 Sistema de Autoatendimento — Lanchonete Maria Bonita

Este projeto é um sistema de autoatendimento desenvolvido para a lanchonete **Maria Bonita**, com o objetivo de agilizar pedidos e otimizar o atendimento ao cliente.  

A proposta principal é acelerar o processo de pedidos e pagamentos, prevenindo filas longas e permitindo que vários clientes façam seus pedidos simultaneamente em totens independentes.

## 📌 Objetivo

Melhorar a experiência do cliente em lanchonetes de alta movimentação, reduzindo o tempo de espera e otimizando o fluxo de pedidos por meio de um sistema intuitivo.


## 🧩 Funcionalidades

- **Tela inicial**: Interface simples onde o cliente insere seu nome para identificar o pedido.
- **Tela de compras**: Permite seleção de produtos com contador de quantidade para cada item.
- **Tela de pagamento**:
  - Exibe um resumo do pedido com valores individuais e o total.
  - Integração com **Mercado Pago** para pagamento via Pix ou cartão de débito.
- **Criação e envio de pedidos** para o banco de dados.
- **Consulta de pedidos em aberto**, com situação do pagamento.
- **Painel administrativo**: Totais de vendas e gerenciamento de produtos, com acesso por login.


## 🛠️ Tecnologias Utilizadas

### 🔹 Frontend
- **HTML**, **CSS**, **JavaScript** — Interface do cliente (totem), incluindo armazenamento local dos produtos selecionados e navegação entre telas.

### 🔹 Backend
- **Node.js** + **Express** — API REST para comunicação entre frontend e banco de dados.
- **MySQL** — Banco de dados de produtos, pedidos e usuários.
- **Mercado Pago SDK** — Para criação de preferências de pagamento e redirecionamento seguro ao checkout.


## ⚙️ Como rodar

1. Instale as dependências com `npm install`.
2. Crie o arquivo `.env` na raiz. Ao iniciar, o servidor avisa se faltar alguma configuração.
   Sem MySQL configurado, o sistema usa um banco interno na pasta `dados/` e grava ali o acesso inicial (requer Node 24 ou superior).
3. Em desenvolvimento, use `npm run dev`. Em produção, `npm run build` e depois `npm start`.

Para proteger senhas antigas gravadas em texto puro, faça backup da tabela `users` e rode `npm run migrar-senhas`.


## 📧 Contato

Desenvolvido por:     
[Adrian J. Quindeler](https://github.com/Adrian-Quindeler),  
[Matheus Oliveira](https://github.com/Matheus-Oli),  
[Oswaldo T. F. Júnior](https://github.com/raijnn),  
[George Belo R. Santos](https://github.com/ManoGeWP)  
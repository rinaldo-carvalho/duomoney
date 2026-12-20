# Money Manager

Primeira versão demonstrável de um app web instalável para acompanhar finanças do casal.

## Rodar localmente

Requer Node.js 20.19+ ou 22.12+.

```sh
npm install
npm run dev
```

O Vite mostra o endereço local. Para validar a compilação e os cálculos:

```sh
npm test
npm run build
npm run preview
```

## O que já funciona

- Visão mensal com entradas, despesas, saldo livre, gráfico de seis meses e distribuição por categoria.
- Navegação de mês, faturas, lançamentos, orçamento, reembolsos e preferências.
- Cadastro e edição de itens em reais, revisão de diferença de total e confirmação de fatura.
- Sugestão da última categoria confirmada para descrição idêntica e mesmo cartão.
- Importação experimental de PDFs com texto, seguida de edição antes de salvar.
- Exportação/restauração JSON, persistência neste navegador e manifesto instalável.

## Limites desta demonstração

Os registros iniciais são fictícios e ficam somente no armazenamento local do navegador. A planilha indicada não permitiu exportação pública na consulta (HTTP 401), então nenhum dado dela foi incluído. Os dados demonstrativos devem ser substituídos ou reiniciados antes de uso real.

O importador de PDF é genérico e reconhece linhas de texto que seguem um padrão de data, descrição e valor em reais. A leitura de PDFs escaneados e layouts específicos de emissores ainda não foi validada. Confira toda importação manualmente.

Ainda não há sincronização entre dispositivos, restauração testada de backups, autenticação, gestão de parcelas de reembolso, conciliação automática de créditos, lançamento de proporções compartilhadas, edição do total de fatura existente ou suporte específico para estornos e valores negativos na interface de resumo. Esses pontos precisam de validação antes de substituir a planilha.

## Dados locais de validação

O app procura `public/initial-data.json` apenas quando ainda não existe uma cópia em `localStorage`. Depois de carregar o arquivo, salva os registros no navegador e seleciona o mês mais recente. O nome está no `.gitignore` para evitar incluir dados financeiros no repositório.

Para a validação local de novembro de 2026, os lançamentos do CSV fornecido foram agrupados por mês e cartão, com a categoria `Compartilhado` normalizada para `Compartilhados`. Os totais oficiais das faturas não estavam no CSV. As receitas, despesas fixas e previsões de reembolso também não foram inferidas.

## Documentação

- [Plano de desenvolvimento](docs/PLANO-DE-DESENVOLVIMENTO.md)
- [Notas da primeira versão](docs/PRIMEIRA-VERSAO.md)

## Tecnologias

Vite, JavaScript, CSS e PDF.js. Os dados monetários são guardados em centavos inteiros.

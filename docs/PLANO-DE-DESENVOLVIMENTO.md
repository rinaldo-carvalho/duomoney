# Money Manager — Plano de desenvolvimento

## 1. Objetivo e premissas

Construir uma PWA pessoal para Rinaldo e Eri acompanharem orçamento, dividirem faturas e conciliarem reembolsos. A primeira entrega deve funcionar no navegador e ser instalável em dispositivos compatíveis. A planilha permanece como referência até a validação de um fechamento real.

O escopo segue o PRD Finanças do Casal. O prazo estimado é de 4 a 8 semanas para uma pessoa desenvolvedora em dedicação consistente, com validações semanais do casal. A estimativa depende dos formatos reais de PDF e da disponibilidade para validar regras financeiras.

## 2. Referência MoneyIn

O [MoneyIn](https://github.com/JpThomaz/MoneyIn) descreve no README gestão familiar, importação e categorização de transações, dashboard e projeções. Sua estrutura documentada separa modelos, esquemas, serviços, rotas e templates, usando FastAPI, SQLModel e SQLite.

| Referência | Aplicação no Money Manager |
| --- | --- |
| Família como unidade financeira | Organizar todos os registros por casal e manter autoria das alterações. |
| Importação e categorização | Inspirar a separação entre leitura de arquivo, revisão e regras de classificação. |
| Dashboard consolidado | Usar visão mensal de entradas, despesas, saldo e pendências. |
| Serviços separados dos modelos | Isolar cálculos financeiros e conciliação para permitir testes independentes. |
| Projeção estatística e chatbot | Avaliar após acumular histórico e validar utilidade. Ficam fora do MVP. |

As referências acima vêm do README. Não foi verificada a implementação interna nem a licença para reaproveitamento de código. O plano propõe aproveitar conceitos e criar implementação própria.

## 3. Arquitetura proposta

- **Interface** — React, TypeScript e Vite, com layout responsivo, navegação por mês e formulário rápido. Manifesto e service worker para instalação e recursos estáticos. Operações financeiras dependem de conexão na primeira versão.
- **Dados** — Supabase com PostgreSQL para registros compartilhados e acesso restrito aos dois integrantes, conforme o PRD. Manter migrações versionadas e exportação restaurável.
- **PDF** — PDF.js no dispositivo para extrair texto. Adaptadores por layout convertem texto em lançamentos candidatos. PDFs digitalizados entram por formulário manual.
- **Publicação** — Cloudflare Pages para a interface. Verificar limites e custos dos serviços antes de publicar.
- **Organização** — módulos de domínio para faturas, classificação, orçamento e reembolsos. Centralizar cálculos e transações que alteram vários registros.

Essa escolha segue a proposta do PRD para reduzir operação de servidor e permitir uso compartilhado. FastAPI e SQLite, usados no MoneyIn, são uma alternativa se houver necessidade de processamento no servidor ou operação local. A decisão pode ser revista após o protótipo de importação.

## 4. Modelo de dados e regras

| Entidade | Conteúdo principal |
| --- | --- |
| Casal e integrantes | Identificação e vínculo dos dois usuários. |
| Fatura | Cartão, período, total informado, estado e identificação de importação. |
| Lançamento | Fatura, data, descrição original e normalizada, cartão, valor em centavos, parcela, tipo e categoria. |
| Classificação | Compartilhados, Eri, Rinaldo ou Outros, observação e origem da sugestão. |
| Regra | Padrão de descrição, cartão, parcela quando disponível e última categoria confirmada. |
| Orçamento | Mês, tipo de entrada ou despesa fixa, descrição e valor. |
| Reembolso e parcela | Descrição, valor esperado, mês previsto e saldo pendente. |
| Recebimento | Valor, data e vínculo opcional com crédito de fatura e parcela esperada. |

Representar valores monetários em centavos inteiros. Distinguir compras e créditos para calcular a soma assinada da fatura. Antes de confirmar, mostrar total informado, soma dos itens e diferença. Ajustes precisam de valor e justificativa registrados. Uma fatura confirmada deve ser reaberta explicitamente para correção.

Compartilhados começam em 50/50 com proporção editável. O tratamento de Outros e estornos deve ser validado antes dos acertos. O saldo livre soma entradas e subtrai despesas fixas e variáveis confirmadas, considerando créditos conciliados uma única vez. Recebimentos parciais reduzem o saldo da parcela e vínculos podem ser desfeitos.

Reimportações devem ser identificadas por arquivo e por dados da fatura. Lançamentos idênticos dentro da mesma fatura podem ser legítimos, portanto a interface deve permitir revisão antes de descartar itens. Sugestões de categoria precisam mostrar a regra de origem e encaminhar ambiguidades à revisão.

## 5. Etapas e entregas

| Etapa | Prazo indicativo | Entrega e critério de saída |
| --- | --- | --- |
| 1. Descoberta | Semana 1 | Obter PDFs reais com texto, registrar layouts, medir tempo atual e decidir Outros, estornos e recebimentos externos. Desenhar telas e exemplos de cálculo. |
| 2. Base do app | Semana 2 | PWA navegável, modelo de dados, migrações, acesso dos dois integrantes e cadastro manual. Validar uso em celular e computador. |
| 3. Faturas | Semanas 3–4 | Importar layouts prioritários, revisar e editar itens, detectar reimportação e conferir totais. Confirmar somente após resolver diferenças. |
| 4. Divisão e orçamento | Semana 5 | Categorias em lote, sugestões explicáveis, divisão editável, entradas e despesas fixas mensais. Dashboard atualizado a partir de registros confirmados. |
| 5. Reembolsos | Semana 6 | Parcelas previstas, sugestões de vínculo com créditos, recebimento parcial, desfazer vínculo e pendências por mês. |
| 6. Validação e publicação | Semanas 7–8 | Testar fechamento real, corrigir divergências, verificar exportação e restauração e publicar a versão instalável. |

As semanas 7 e 8 reservam espaço para ajustes dos PDFs e validação. Uma entrega em quatro semanas exigiria sobreposição de etapas e layouts já conhecidos, mantendo os requisitos do PRD. Reestimar após a descoberta.

## 6. Backlog prioritário

1. Criar navegação mensal, componentes de formulário e estados vazios.
2. Implementar lançamentos manuais e cálculos determinísticos antes da importação.
3. Criar adaptadores de PDF com arquivos de teste anonimizados e prévia editável.
4. Implementar fechamento com conferência de totais e registro de ajustes.
5. Criar classificação em lote e regras baseadas em histórico confirmado.
6. Implementar orçamento, divisão compartilhada e resumo mensal.
7. Implementar parcelas, recebimentos e conciliação com créditos.
8. Adicionar exportação, restauração e instalação da PWA.

## 7. Testes e aceite

- **Importação** — testar layouts reais, vírgula decimal, parcelas, créditos, itens repetidos e PDF sem texto. Toda diferença de total deve ficar visível antes do fechamento.
- **Cálculos** — testar divisão 50/50 e proporções editadas, arredondamento em centavos, Outros, estornos e créditos sem dupla contagem.
- **Reembolso** — testar parcela vencida, recebimento parcial, vínculo desfeito e prevenção de recebimento duplicado.
- **Fluxo** — importar, revisar, classificar, fechar e conferir o dashboard em celular e computador. Exportar e restaurar uma cópia de teste, comparando totais e vínculos.
- **Métricas** — medir tempo de divisão nos dois primeiros fechamentos e comparar à linha de base. Buscar redução de 50%, reconciliação de 100% dos valores importados e exibição de todos os reembolsos pendentes.

## 8. Decisões e riscos

| Questão | Ação |
| --- | --- |
| Variedade dos PDFs | Priorizar os cartões usados pelo casal e manter entrada manual para layouts desconhecidos. |
| Significado de Outros | Confirmar na descoberta antes de calcular acertos entre pessoas. |
| Estornos e recebimentos externos | Definir como afetam fatura e orçamento; incluir recebimentos externos se validados no escopo. |
| Histórico insuficiente | Usar regras explícitas e deixar correspondências ambíguas para revisão. |
| Limites e continuidade dos serviços | Conferir planos vigentes antes da publicação e testar cópia exportada. |

Ficam fora da primeira versão conexão direta com bancos, pagamentos, lojas de aplicativos, OCR de PDFs digitalizados, chatbot e previsão estatística. Reavaliar após dois fechamentos reais.

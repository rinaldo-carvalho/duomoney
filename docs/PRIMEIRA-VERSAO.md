# Money Manager — primeira versão para validação

## Propósito

Entregar um protótipo navegável que permita validar os cálculos e a organização das tarefas antes de integrar um banco de dados compartilhado.

## Preparação dos dados

A planilha de referência respondeu HTTP 401 para a exportação CSV. Para não bloquear a interface, a demonstração recebe valores e descrições fictícios. Não são amostras de transações reais.

## Roteiro sugerido de validação

1. Abra o mês atual e compare o saldo livre com o cálculo esperado.
2. Navegue pelos meses e veja se a entrada, despesas fixas e gastos variáveis acompanham o período.
3. Em **Orçamento**, altere uma entrada ou despesa e confira o saldo.
4. Em **Faturas**, crie uma fatura de revisão, inclua itens e compare a soma com o total informado. Uma diferença impede a confirmação.
5. Teste a importação com um PDF textual, revise cada item e compare com o documento original.
6. Em **Reembolsos**, altere esperado e recebido, depois confira o valor a receber no painel.
7. Exporte o JSON e use a restauração em uma cópia separada para avaliar portabilidade.

## Critérios para evoluir

- Obter um PDF real de cada layout prioritário e medir acurácia de extração.
- Validar a divisão de despesas compartilhadas, Outros, estornos e créditos.
- Confirmar a necessidade de receber reembolsos fora da fatura e de parcelar valores esperados.
- Concordar com o modelo de dados compartilhado e com a publicação.

Os requisitos de sincronização entre duas pessoas, parcelas e vínculos de reembolso continuam pendentes e não devem ser inferidos a partir desta demonstração local.

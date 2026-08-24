# Manual do Usuário - Midas App

Este documento fornece instruções detalhadas sobre o funcionamento e a utilização do aplicativo Midas, um ecossistema completo para gestão patrimonial unificada, englobando finanças tradicionais e criptoativos.

## 1. Visão Geral

O Midas foi desenvolvido para consolidar todos os aspectos da vida financeira em um único painel. Através dele, é possível monitorar contas bancárias, corretoras, dinheiro em espécie e carteiras de criptomoedas com cotações atualizadas em tempo real ou definidas manualmente.

## 2. Dashboard Principal

O Dashboard atua como o centro nervoso da aplicação. Ao acessá-lo, você visualizará:
- **Patrimônio Total:** A consolidação de todos os saldos, convertidos para a moeda base escolhida (BRL, USD, EUR, etc).
- **Alocação de Ativos:** Gráficos que exibem a distribuição do patrimônio entre as diferentes categorias (Moedas Fiduciárias, Criptoativos, Caixinhas, etc).
- **Resumo de Receitas e Despesas:** Um consolidado das movimentações do mês vigente.
- **Gráficos de Patrimônio:** A evolução histórica e distribuição da carteira.

## 3. Gestão de Contas e Carteiras

Esta sessão permite cadastrar os locais onde seus recursos estão armazenados.
- **Tipos de Contas:** Banco, Corretora Tradicional, Dinheiro Físico, Caixinha Digital e Carteira Cripto.
- **Adição de Saldos:** Ao criar uma conta fiduciária, você deve informar a moeda correspondente (BRL, USD, EUR). Para carteiras cripto, você informará o saldo fracionário de cada criptomoeda (BTC, ETH, SOL, USDC e personalizadas).
- **Caixinhas e Delegações:** É possível alocar parte do saldo de uma conta para objetivos específicos (Caixinhas), separando o saldo livre do saldo reservado.
- **Ferramenta de Conversão:** Utilizada para simular conversões cambiais e cripto baseadas nas cotações no momento da visualização.

## 4. Transações e Movimentações

O livro-caixa do sistema, onde todas as entradas e saídas são registradas.
- **Receitas, Despesas e Transferências:** Categorize e defina o valor, conta de origem (e destino), data e nível de prioridade (Ex: Gasto Essencial, Lazer, etc).
- **Impacto no Saldo:** Toda transação confirmada ajusta automaticamente o saldo da conta relacionada.

## 5. Categorias e Despesas Fixas

- **Categorias:** Organize suas despesas. É possível definir um limite orçamentário mensal para cada categoria. O sistema avisará quando o limite estiver próximo de ser ultrapassado.
- **Despesas Fixas:** Módulo para gerenciar contas recorrentes (aluguel, mensalidades, assinaturas). Você pode dar baixa mensalmente nas despesas fixas cadastradas.

## 6. Metas e Investimentos Tradicionais

- **Metas Financeiras:** Cadastre objetivos (ex: Viagem, Troca de Carro), defina o valor alvo e vincule depósitos mensais para visualizar o progresso.
- **Investimentos:** Gerencie ativos tradicionais como Renda Fixa, Ações e Fundos, acompanhando a rentabilidade aplicada.

## 7. Criptomoedas Personalizadas

Local destinado ao cadastro de tokens alternativos e memecoins que não possuem suporte nativo no sistema.
- **Criação e Edição:** Informe o Nome, Símbolo (Ticker), Rede e Cotação Inicial em dólares.
- **Upload de Logos:** O sistema suporta formatos vetoriais (SVG) ou PNG (recomenda-se fundo transparente em 128x128px) para representação visual da moeda nas carteiras.
- **Integração Nativas:** Moedas como BTC, ETH, SOL e USDC já possuem suporte no sistema, porém, é possível enviar uma versão personalizada de seus logos cadastrando um token com seus respectivos símbolos. O sistema unificará a imagem enviada ao ativo nativo.

## 8. Estratégia DCA (Dollar Cost Averaging)

Módulo analítico avançado focado na gestão profissional de acumulação ou venda progressiva de criptoativos.
- **Regiões de Preço:** Defina zonas de valor (Ex: de $80.000 a $90.000 para o Bitcoin) e especifique a porcentagem alvo de caixa (USDC) que a carteira deverá ter ao atingir aquele valor.
- **Alertas de Rebalanceamento:** Se o preço do ativo atingir a região configurada e seu saldo estiver fora do percentual alvo, o sistema gerará alertas automáticos sugerindo o volume exato de compra (para diminuir caixa) ou venda (para aumentar caixa) necessário para readequar a estratégia.
- **Notas Estratégicas:** Adicione lembretes e planos de execução exclusivos para cada conta.

## 9. Família (Gestão Compartilhada)

Para cenários onde múltiplos indivíduos compõem um grupo familiar.
- **Membros:** Cadastre membros da família.
- **Divisão Proporcional:** As contas e despesas podem ser atribuídas a membros específicos, permitindo observar qual a parcela do patrimônio pertence a cada integrante.

## 10. Ajustes e Segurança

Acesso às configurações globais do sistema.
- **Moeda Base:** Altere a moeda principal do aplicativo (todas as conversões do Dashboard seguirão esta moeda).
- **Modo Privacidade:** Oculta saldos nominais, substituindo-os por asteriscos para ambientes públicos.
- **Cotações Manuais:** Por padrão o Midas busca as cotações globalmente. Contudo, é possível forçar preços manuais. Neste caso, as cotações informadas pelo usuário (incluindo as moedas personalizadas) sobrepõem as cotações de mercado.
- **Tema Visual:** Alternância manual entre modos Claro (Light) e Escuro (Dark).

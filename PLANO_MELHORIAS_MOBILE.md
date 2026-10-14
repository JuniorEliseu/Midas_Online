# 📱 Plano de Ação & Melhorias: Versão Mobile / App (Projeto Midas Wb)

**Data de Elaboração:** 12 de Outubro de 2026  
**Status:** ✅ Concluído e Validado  
**Objetivo:** Solucionar os problemas críticos de diagramação do cabeçalho em smartphones, suporte a *notch* / barra de status, seleção de moedas e implementar navegação por gestos (*swipe* lateral).

---

## 1. Diagnóstico dos Problemas Identificados

| Problema Relatado | Causa Raiz Técnica | Impacto no Usuário | Status |
| :--- | :--- | :--- | :--- |
| **Cabeçalho sob a hora e bateria** | Falta da variável CSS `env(safe-area-inset-top)` no topo do `Header` / `App`. O `viewport-fit=cover` estende a tela até o topo absoluto do display sem compensar o *notch/Dynamic Island*. | Ícones e títulos ficam sobrepostos pela barra de status do sistema operacional (Android/iOS). | ✅ Resolvido |
| **Moedas transbordando a tela** | O seletor de moedas (`BRL`, `USD`, `USDC`, `EUR`) renderizava 4 botões horizontais estáticos lado a lado em uma barra de altura fixa de 64px (`h-16`), disputando largura com o logo e outros 3 botões. | Em telas de 360px a 390px, a largura excede 100%, empurrando os elementos para fora da viewport (*overflow-x* invisível). | ✅ Resolvido |
| **Impossível ocultar valores ou mudar tema** | Como as moedas empurravam o lado direito para fora do limite da tela, os botões de Privacidade (olho) e Tema (sol/lua) ficavam inacessíveis ou cortados. | O usuário não consegue utilizar recursos centrais de privacidade ou mudar o tema. | ✅ Resolvido |
| **Falta de navegação por gestos (Swipe)** | As rotas eram alternadas apenas por clique na `BottomNav` ou `Sidebar`, sem escuta de eventos de toque (`touchstart`, `touchend`). | A usabilidade em uma só mão ficava restrita a toques inferiores, sem o padrão fluído de apps modernos (Instagram/WhatsApp/Nubank). | ✅ Resolvido |

---

## 2. Soluções e Arquitetura Proposta

### 2.1. Ajuste de Safe Area & Margem Superior do Header (Android / iOS)
- **Container do Header & Status Bar:** 
  - Definido no CSS que em smartphones a variável `--safe-area-top` assume `max(32px, env(safe-area-inset-top, 32px))`. Isso garante que em dispositivos Android (onde `env()` retorna 0px no WebView) o cabeçalho sempre tenha pelo menos 32px de respiro, empurrando o menu hamburger e o logo para baixo do relógio e ícones de bateria.
  - A barra superior preenche o fundo de ponta a ponta sob a barra de status de forma transparente/blur, com os botões perfeitamente operáveis.
- **Drawer Lateral (Sidebar Mobile):**
  - Aplicado `pt-[var(--safe-area-top)]` e `pb-[var(--safe-area-bottom)]` no menu off-canvas.

### 2.2. Rediagramação Responsiva do Cabeçalho & Seletor de Moeda
1. **Seletor de Moeda Anti-Sangramento (`CurrencySelector.tsx`):**
   - No Mobile: Botão compacto elegante (`[ 🇧🇷 BRL ▾ ]`) que abre um modal flutuante centralizado na tela com backdrop escuro, opções em cards táteis (BRL, USD, USDC, EUR), bandeiras e fechamento fácil. Impossível sangrar para fora da tela.
   - No Desktop: Mantido o segmented control horizontal expansivo.
2. **Cluster de Ações Rápidas (Direita):**
   - Agrupamento harmônico dos 3 ícones com área de toque mínima acessível e feedback háptico via vibração:
     1. Dropdown da Moeda Base (`BRL ▾`)
     2. Modo Privacidade (`Olho` com badge e cor âmbar ativa)
     3. Alternador de Tema (`Sol` / `Lua`)
3. **Logo e Identidade Compactos:**
   - Monograma 'M' estilizado e título 'Midas' limpo em celulares, liberando largura total para as ações.

### 2.3. Centralização de Modais & Caixas Flutuantes (`Modal.tsx` & React Portal)
- **Diagnóstico do problema de rolagem:** Como os modais eram renderizados dentro de `<main>` (que possui `overflow-y-auto`) e dentro de um container com CSS animation/transform, a especificação do CSS fazia com que `position: fixed` ficasse preso ao elemento pai transformado e à altura do documento, obrigando o usuário a rolar a tela para baixo para encontrar o modal.
- **Solução com React Portal:**
  - O componente `<Modal>` agora utiliza `createPortal(modalContent, document.body)`. Isso injeta o modal diretamente no elemento raiz `<body>`, desacoplado de qualquer container com rolagem ou animação CSS.
  - A animação `.animate-view-entry` foi ajustada para finalizar com `transform: none` para não reter contexto de empilhamento.
  - O modal agora abre **instantaneamente centralizado na viewport do celular**, sem que o usuário precise rolar um único pixel.
  - Mantido `max-h-[84vh]`, `rounded-2xl` e margens de safe-area superior e inferior (`pt-[max(1rem,var(--safe-area-top))] pb-[max(1rem,var(--safe-area-bottom))]`).
  - O mesmo foi aplicado ao modal de seleção de moeda em `CurrencySelector.tsx`.

### 2.4. Navegação Lateral por Gestos (Swipe Navigation)
Implementação de gesto touch natural nas telas principais via hook `useSwipeGesture`:
- **Fluxo de Abas Primárias do BottomNav:**
  `[ Início / Dashboard ]` ⇄ `[ Lançamentos ]` ⇄ `[ Contas & Carteiras ]` ⇄ `[ Caixinhas & Metas ]`
- **Filtro de Intenção Rigoroso:**
  - Tolerância e prioridade a rolagem vertical (`Math.abs(deltaX) > Math.abs(deltaY) * 1.5`).
  - Limite de distância horizontal (`threshold: 60px`) e tempo máximo (`650ms`).
  - Proteção de borda contra gestos nativos do sistema (`clientX > 24px`).
  - Proteção de componentes (`input`, `textarea`, `table`, `.overflow-x-auto`).
  - Animação sutil de transição (`.animate-view-entry`).

---

## 3. Plano de Execução & Status

### Fase 1: Correção Estrutural de Safe Area e Viewport
- [x] Atualizar `src/index.css` com classes utilitárias e variáveis com fallback para Android (`max(32px, env(safe-area-inset-top, 32px))`).
- [x] Aplicar no `Header.tsx`, `Sidebar.tsx` e `BottomNav.tsx` o distanciamento da barra de status (relógio) e barra inferior de navegação do dispositivo.

### Fase 2: Redesenho do Header Mobile & Seletor de Moeda
- [x] Criar o componente `CurrencySelector` adaptativo:
  - Mobile: Botão compacto com modal flutuante centralizado à prova de sangramento.
  - Desktop: Segmented control horizontal existente.
- [x] Reorganizar o layout do `Header.tsx` garantindo visibilidade imediata de:
  - Botão Menu lateral (Hamburger)
  - Logo Midas
  - Dropdown Moeda Base
  - Botão Privacidade (Eye)
  - Botão Tema Claro/Escuro (Sun/Moon)

### Fase 3: Centralização de Modais & Caixas Flutuantes
- [x] Atualizar `src/components/ui/Modal.tsx` para posicionamento perfeitamente centralizado na viewport.
- [x] Garantir respiro vertical (`max-h-[84vh]` com safe-area) para que botões de Cancelar/Confirmar nunca invadam a barra de navegação inferior do celular.

### Fase 4: Implementação do Swipe Navigation
- [x] Criar o hook customizado `src/hooks/useSwipeGesture.ts`:
  - Captura `onTouchStart`, `onTouchMove`, `onTouchEnd`.
  - Calcula delta X e delta Y.
  - Alterna entre as abas principais com validação de limites (início e fim da lista).
- [x] Integrar o hook no container `<main>` em `src/App.tsx`.
- [x] Adicionar keyframe animation suave de entrada das telas.

### Fase 5: Testes de Validação e Sincronização Android
- [x] Simular nos tamanhos de tela mobile mais comuns (iPhone SE/13/14 375px e Android/Samsung Galaxy 360px).
- [x] Testar interações de toque, abertura do dropdown de moeda, troca de moeda em tempo real e modo de privacidade.
- [x] Testar abertura e botões do modal de lançamentos centralizado.
- [x] Validar compilação TypeScript (`tsc --noEmit`) e build de produção (`vite build`) com zero erros.
- [x] Correção do fluxo de "Ajustar (saldo)": retenção do objeto da conta em estado (`adjustAccount`), fallback seguro de tokens cripto (`customCryptos`), exibição do nome e moeda da conta no modal e eliminação de falhas de renderização em contas específicas.
- [x] Substituição do "M" amarelo pelo logotipo oficial da mão dourada (`/logo.png`) no cabeçalho e drawer lateral em ambas as versões (Web e Android).
- [x] Fixação e centralização no topo dos cards de hover/tooltips em todos os gráficos (evolução patrimonial, fluxo de caixa, alocação e categorias) com `confine: true` e eliminação de etiquetas externas de fatias que cortavam a tela.
- [x] Unificação do seletor de moedas em formato cascata tanto na versão Web (Desktop) quanto no app Android.
- [x] Geração e atualização dos APKs nativos Android (`app-release.apk` e `app-debug.apk`).

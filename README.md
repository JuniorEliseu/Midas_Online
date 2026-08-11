[🇺🇸 English](#english-version) | [🇧🇷 Português](#versão-em-português)

<a name="versão-em-português"></a>
# Sistema Midas Wb - Planejamento Financeiro & Patrimônio (Cloud Sync)

![Status do Build](https://img.shields.io/badge/Build-Est%C3%A1tico%20SPA-00E676?style=for-the-badge)
![Arquitetura](https://img.shields.io/badge/Arquitetura-Cloud%20Native%20%7C%20Real--Time-3B82F6?style=for-the-badge)
![Tecnologia](https://img.shields.io/badge/Stack-React%2018%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=for-the-badge)
![Banco de Dados](https://img.shields.io/badge/Banco-Firebase%20Firestore-FFCA28?style=for-the-badge)
![Autenticação](https://img.shields.io/badge/Auth-Google%20Login-4285F4?style=for-the-badge)

---

## 1. Resumo & Proposta do Projeto

O **Midas Wb** é uma aplicação web profissional de gerenciamento financeiro pessoal e controle de patrimônio misto (ativos tradicionais da Bolsa de Valores, Renda Fixa, Contas Bancárias, Moedas Fiduciárias e criptoativos com **Pools de Liquidez DeFi**). 

Nesta versão **Cloud Native**, a aplicação foi evoluída para oferecer **Sincronização em Tempo Real** através do Firebase. O usuário pode acessar sua conta via **Google Login** de qualquer dispositivo, e seus dados estarão perfeitamente sincronizados na nuvem. A nova arquitetura também introduz o inovador recurso de **Compartilhamento Familiar**, permitindo que múltiplos usuários (como cônjuges) gerenciem o mesmo patrimônio simultaneamente.

O design visual segue o padrão **Premium Modern Dark/Light Mode**, utilizando efeitos de *Glassmorphism*, gradientes suaves, animações reativas e paleta de cores harmonizada.

---

## 2. Funcionalidades de Destaque

- **Autenticação Segura & Cloud Sync**: Login via Google com um clique. Todos os dados são salvos na nuvem (Firestore) em tempo real, permitindo uso perfeito entre celular e computador sem perda de dados.
- **Compartilhamento Familiar (Family Mode)**: Gere um código de convite seguro (com PIN de validação) para permitir que outra pessoa sincronize a dashboard dela com a sua. O Administrador pode ver quem está na conta e remover o acesso a qualquer momento.
- **Módulo de Investimentos DeFi & Simulador de Impermanent Loss**: Laboratório matemático interativo para cálculo reativo de *Impermanent Loss* em protocolos de Automated Market Makers (AMM).
- **Caixinhas Multi-Contas (Objetivos Patrimoniais)**: Sistema inteligente de delegação de saldos. Você pode "reservar" fundos de múltiplas contas (ex: Nubank e XP) para uma mesma Caixinha.
- **Proteção Automática de Gastos**: O motor inteligente do Midas deduz automaticamente fundos atrelados a caixinhas caso o usuário realize gastos que ultrapassem seu "Saldo Livre".
- **Integração de Cotações**: O sistema consome APIs (AwesomeAPI, Binance, CoinGecko) para puxar taxas do Dólar, Euro e Criptomoedas ao vivo, mantendo o valor do seu portfólio sempre atualizado.

---

## 3. Stack Tecnológica & Justificativas

A seleção tecnológica foi guiada pelos princípios de **SOLID, Clean Code, DRY** e separação de responsabilidades:

| Componente | Tecnologia | Justificativa Arquitetural |
| :--- | :--- | :--- |
| **Core & UI** | **React (com TypeScript rigoroso)** | Framework declarativo líder na indústria, conferindo segurança de tipagem e alta modularidade. |
| **Bundler** | **Vite** | Empacotador de última geração, gerando builds estáticas altamente otimizadas. |
| **Backend as a Service** | **Firebase (Auth & Firestore)** | Solução robusta do Google para banco de dados NoSQL em tempo real, garantindo sync instantâneo e regras de segurança avançadas nativas. |
| **Estilização** | **TailwindCSS + Lucide Icons** | Estilização por classes utilitárias de alta performance. Suporte perfeito a Dark Mode (`darkMode: 'class'`) e efeitos de vidro. |
| **Estado Global** | **Zustand** | Gerenciador de estado leve (~1KB), perfeito para gerenciar o estado da conta ativa e temas. |
| **Sincronização UI** | **React Firebase Hooks** | Provê reatividade absoluta ligando as coleções do Firestore diretamente ao ciclo de vida dos componentes React (`useCollection`). |
| **Gráficos** | **Apache ECharts** | Biblioteca de visualização de dados gerando gráficos de alocação (pizza/rosquinha) com animações fluidas. |

---

## 4. Estrutura do Banco de Dados (Firestore NoSQL)

O banco de dados roda em tempo real no **Google Cloud Firestore**. A estrutura é baseada em `Households` (Grupos Familiares). Todo documento pertence a um `householdId` (geralmente o UID do criador), garantindo isolamento absoluto de dados entre os usuários.

Coleções principais:
1. **`users`**: Perfis dos usuários. Armazena o `activeHouseholdId` que define se ele está na própria conta ou espelhando a conta de um parceiro.
2. **`invites`**: Gerenciador de convites do Compartilhamento Familiar (com PIN de 6 dígitos e controle de status).
3. **`accounts`**, **`transactions`**, **`goals`**, **`investments`**, **`defiPools`**: Coleções de dados financeiros que sempre contém a chave primária `householdId` para garantir que as queries apenas retornem dados autorizados.

---

## 5. Guia de Instalação e Execução

Para rodar o projeto localmente em sua máquina:

### Pré-requisitos
- **Node.js** (Versão 18 ou superior)
- Um projeto no **Firebase Console** (com Authentication (Google) e Firestore habilitados).

### Configurando Variáveis de Ambiente
Na raiz do projeto, você notará o arquivo `.env.example`. Crie uma cópia dele, renomeie para `.env` e preencha com as chaves do seu projeto Firebase:
```env
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu_dominio.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu_projeto_id
VITE_FIREBASE_STORAGE_BUCKET=seu_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
VITE_FIREBASE_APP_ID=seu_app_id
```

### Inicializando o Projeto
1. Instale todas as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
3. Acesse `http://localhost:5173`. Você precisará fazer o login com o Google para iniciar. O Firebase sincronizará tudo automaticamente!

---

## 6. Sincronização em Múltiplas Máquinas (Sem Hospedagem)

Para rodar a aplicação em dois ou mais computadores diferentes (ex: você e seu cônjuge) mantendo os mesmos dados sincronizados sem precisar hospedar o site na internet:

1. Transfira a pasta completa do projeto para a outra máquina.
2. **Crucial:** Certifique-se de que o arquivo `.env` (com as **suas** chaves do Firebase) também seja copiado para a raiz do projeto na outra máquina. É isso que conectará a outra máquina ao seu banco de dados e não a um novo.
3. Na outra máquina, inicie o projeto normalmente e faça login com uma conta Google diferente.
4. O administrador principal gera um convite no "Compartilhamento Familiar", e o novo usuário insere o ID e PIN para espelhar as contas instantaneamente.

---

## 7. Guia de Compilação Estática para Produção (Build)

Apesar de utilizar um banco de dados em nuvem, a aplicação em si continua sendo uma **Single Page Application Estática**. Pode ser hospedada gratuitamente no GitHub Pages, Vercel ou Netlify.

No terminal, execute:
```bash
npm run build
```
A pasta `/dist/` gerada pode ser enviada diretamente para a hospedagem. O lado do cliente fará todas as requisições autenticadas para o servidor do Firebase.

---
---

<a name="english-version"></a>
# Midas Wb System - Financial & Wealth Planning (Cloud Sync)

![Build Status](https://img.shields.io/badge/Build-Static%20SPA-00E676?style=for-the-badge)
![Architecture](https://img.shields.io/badge/Architecture-Cloud%20Native%20%7C%20Real--Time-3B82F6?style=for-the-badge)
![Stack](https://img.shields.io/badge/Stack-React%2018%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=for-the-badge)
![Database](https://img.shields.io/badge/Database-Firebase%20Firestore-FFCA28?style=for-the-badge)
![Authentication](https://img.shields.io/badge/Auth-Google%20Login-4285F4?style=for-the-badge)

---

## 1. Summary & Project Proposal

**Midas Wb** is a professional web application for personal financial management and mixed wealth tracking (traditional stock market assets, fixed income, bank accounts, fiat currencies, and crypto assets including **DeFi Liquidity Pools**).

In this **Cloud Native** version, the application has evolved to offer **Real-Time Synchronization** through Firebase. Users can securely access their accounts via **Google Login** from any device, with data perfectly synced in the cloud. The new architecture also introduces the innovative **Family Sharing** feature, allowing multiple users (such as spouses) to manage the same wealth dashboard simultaneously.

The visual design follows a **Premium Modern Dark/Light Mode** standard, featuring Glassmorphism, smooth gradients, reactive animations, and a harmonized color palette.

---

## 2. Highlighted Features

- **Secure Auth & Cloud Sync**: One-click Google Login. All data is securely saved in the cloud (Firestore) in real-time, allowing seamless usage across mobile and desktop.
- **Family Sharing Mode**: Generate a secure invite code (with a 6-digit validation PIN) to allow another person to mirror their dashboard to yours. The Administrator can see active guests and revoke access at any time.
- **DeFi Investments Module & Impermanent Loss Simulator**: An interactive mathematical lab for reactive calculation of *Impermanent Loss* in Automated Market Maker (AMM) protocols.
- **Multi-Account Goals (Wealth Stashes)**: A sophisticated balance delegation system. It allows you to "reserve" funds from multiple distinct accounts towards a single Goal.
- **Automatic Expense Protection**: The intelligent engine automatically deducts goal allocations if an outgoing transaction exceeds your "Free Balance".
- **Live Exchange Rates Integration**: The system consumes APIs (AwesomeAPI, Binance, CoinGecko) to fetch live Dollar, Euro, and Crypto rates.

---

## 3. Tech Stack & Justifications

The technology selection was guided by **SOLID, Clean Code, DRY** principles:

| Component | Technology | Architectural Justification |
| :--- | :--- | :--- |
| **Core & UI** | **React (with strict TypeScript)** | Industry-leading declarative framework, providing type safety and high modularity. |
| **Bundler** | **Vite** | Next-generation bundler, outputting highly optimized static builds. |
| **Backend as a Service** | **Firebase (Auth & Firestore)** | Robust NoSQL real-time cloud database by Google, ensuring instant sync and native security rules. |
| **Styling** | **TailwindCSS + Lucide Icons** | High-performance utility-class styling, enabling responsive design systems with Dark Mode (`darkMode: 'class'`). |
| **Global State** | **Zustand** | Lightweight, reactive state manager without boilerplate, perfect for active household states. |
| **UI Sync** | **React Firebase Hooks** | Provides absolute reactivity by linking Firestore collections directly to React component lifecycles (`useCollection`). |
| **Charts** | **Apache ECharts** | Highly customizable financial data visualization library generating fluid allocation pie/donut charts. |

---

## 4. Database Structure (Firestore NoSQL)

The database runs in real-time on **Google Cloud Firestore**. The structure revolves around `Households` (Family Groups). Every document belongs to a `householdId` (usually the creator's UID), ensuring absolute data isolation between users.

Main collections:
1. **`users`**: User profiles. Stores the `activeHouseholdId`, defining whether they are in solo mode or mirroring a partner's account.
2. **`invites`**: Invite manager for Family Sharing (featuring 6-digit PINs and status control).
3. **`accounts`**, **`transactions`**, **`goals`**, **`investments`**, **`defiPools`**: Financial data collections that always carry the `householdId` primary key to guarantee queries only return authorized data.

---

## 5. Installation and Execution Guide

To run the project locally on your machine:

### Prerequisites
- **Node.js** (Version 18 or higher)
- A project in the **Firebase Console** (with Authentication (Google) and Firestore enabled).

### Setting Up Environment Variables
At the root of the project, you will find an `.env.example` file. Create a copy of it, rename it to `.env`, and fill it with your Firebase project keys:
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_domain.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Initializing the Project
1. Install all dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Go to `http://localhost:5173`. You will need to log in with Google to start. Firebase will automatically sync everything!

---

## 6. Running on Multiple Machines (Without Hosting)

To run the application on two or more different computers (e.g., you and your spouse) keeping the exact same synchronized data without needing to host the site online:

1. Transfer the complete project folder to the other machine.
2. **Crucial:** Make sure the `.env` file (containing **your** Firebase keys) is also copied to the root of the project on the other machine. This is what connects the other machine to your database instead of creating a new one.
3. On the other machine, start the project normally and log in with a different Google account.
4. The main administrator generates an invite in the "Family Sharing" tab, and the new user inputs the ID and PIN to mirror the accounts instantly.

---

## 7. Static Build Guide (Production)

Despite using a cloud database, the application itself remains a **Static Single Page Application (SPA)**. It can be hosted for free on GitHub Pages, Vercel, or Netlify.

In the terminal, run:
```bash
npm run build
```
The generated `/dist/` folder can be uploaded directly to your hosting provider. The client-side will make all the necessary authenticated requests to the Firebase server.

---

## 8. Firebase Setup Guide (Step by Step)

To run this project locally or put it online, you need to create a project in Firebase to act as your backend (Database and Authentication). Follow these steps carefully:

### Step 1: Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and log in with your Google account.
2. Click on **"Add project"** (or Create a project).
3. Name your project (e.g., "Midas Wealth" or "Projeto Midas").
4. You can disable Google Analytics for this project as it's not strictly necessary.
5. Click **"Create project"** and wait for it to finish. Click **"Continue"**.

### Step 2: Register your Web App
1. On the project overview page, click the **Web icon (`</>`)** to add Firebase to your web app.
2. Give your app a nickname (e.g., "Midas Web App"). You don't need to check "Also set up Firebase Hosting" for now.
3. Click **"Register app"**.
4. You will see a `firebaseConfig` object with your API keys. **Leave this tab open** or copy the values, you will need them for your `.env` file later. Click "Continue to console".

### Step 3: Enable Authentication (Google Login)
1. On the left menu, go to **Build > Authentication**.
2. Click **"Get started"**.
3. In the "Sign-in method" tab, click on **"Google"** under the "Additional providers" section.
4. Toggle **"Enable"** in the top right.
5. Provide a support email (usually your own Google account email).
6. Click **"Save"**.

### Step 4: Setup Firestore Database
1. On the left menu, go to **Build > Firestore Database**.
2. Click **"Create database"**.
3. Choose a location close to you (e.g., `us-central1` or `southamerica-east1`) and click **"Next"**.
4. Choose **"Start in test mode"** (we can update security rules later) and click **"Enable"**.
5. Once the database is created, go to the **"Rules"** tab.
6. Replace the existing rules with the following basic rules to ensure users can only access their own household data (Optional but recommended for security):
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      // Basic rule: Allow read/write if the user is authenticated. 
      allow read, write: if request.auth != null;
    }
  }
}
```
7. Click **"Publish"**.

### Step 5: Fill the `.env` File
Now that your Firebase project is ready, you need to link it to the code.

1. Go back to your code editor.
2. In the root folder of the project, duplicate the file `.env.example` and rename the copy to `.env` (if you haven't already).
3. Go back to the Firebase Console. If you lost your keys, go to **Project settings** (gear icon) > **General** tab, scroll down to "Your apps", and find the `firebaseConfig` block.
4. Fill your `.env` file matching the variables. It should look exactly like this:

```env
VITE_FIREBASE_API_KEY=AIzaSyB...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:123456...:web:abcde...
```
*(Make sure not to include quotation marks `"` around the values).*

### Step 6: Run the Project
With the database ready and the `.env` filled, you can finally run the project:
1. Run `npm install` in your terminal if you haven't already.
2. Run `npm run dev`.
3. Open `http://localhost:5173`, click on "Login with Google", and start using your own instance of Midas!

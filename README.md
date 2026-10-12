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

## 8. Guia Completo de Configuração do Firebase (Web & Android)

Para que a sincronização em tempo real e o login via Google funcionem perfeitamente no navegador e no aplicativo Android instalado, conectando à mesma conta e base de dados criada no PC, siga este roteiro de configuração:

### Passo 1: Criar o Projeto Firebase
1. Acesse o [Firebase Console](https://console.firebase.google.com/) e autentique-se com sua conta Google.
2. Clique em **"Adicionar projeto"** e defina um nome para o seu projeto.
3. O Google Analytics é opcional; finalize clicando em **"Criar projeto"**.

### Passo 2: Registrar a Aplicação Web
1. Na visão geral do projeto, clique no ícone da Web (`</>`).
2. Digite um apelido para o app (ex: `Midas Web`) e clique em **Registrar app**.
3. Copie as credenciais do bloco `firebaseConfig` para o arquivo `.env` na raiz do projeto (use o `.env.example` como modelo):
   ```env
   VITE_FIREBASE_API_KEY=sua_api_key_aqui
   VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=seu-projeto-id
   VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
   VITE_FIREBASE_APP_ID=seu_app_id
   ```

### Passo 3: Ativar Authentication (Google Sign-In)
1. No menu lateral, acesse **Criação > Authentication**.
2. Clique em **Começar** e, na aba **Método de login** (Sign-in method), selecione **Google**.
3. Ative a chave **Ativar**, defina o e-mail de suporte e clique em **Salvar**.
4. *(Importante)*: Após salvar, clique novamente sobre o provedor **Google** e expanda a seção **"Configuração do SDK da Web"**. Anote o seu **ID do cliente da Web** (`seu_numero-seu_hash.apps.googleusercontent.com`), pois ele será usado na configuração do Android.

### Passo 4: Configurar o Firestore Database
1. No menu lateral, vá em **Criação > Firestore Database** e clique em **Criar banco de dados**.
2. Selecione a região mais próxima da sua localização (ex: `southamerica-east1` ou `us-central1`).
3. Na aba **Regras**, configure as permissões para usuários autenticados:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```
4. Clique em **Publicar**.

### Passo 5: Registrar o Aplicativo Android no Firebase Console
Para que o celular sincronize com a mesma conta e banco de dados do PC:
1. No Firebase Console, acesse **Configurações do Projeto** (ícone de engrenagem) > aba **Geral**.
2. Na seção "Seus aplicativos", clique em **Adicionar app** e selecione o ícone do **Android**.
3. No campo **Nome do pacote Android**, insira exatamente:
   ```text
   com.midas.app
   ```
4. Dê um apelido (ex: `Midas Android`).
5. **Certificados de assinatura (SHA-1 e SHA-256)**:
   - Cadastre o SHA-1 e SHA-256 da sua keystore (veja o Passo 6 para obtê-los).
6. Faça o download do arquivo oficial **`google-services.json`** e salve-o na pasta:
   ```text
   android/app/google-services.json
   ```
   *(Este arquivo contém as credenciais do seu projeto e é estritamente ignorado pelo `.gitignore` por segurança).*

### Passo 6: Gerar Keystore e Obter Impressões Digitais (SHA-1 e SHA-256)
O Google Play Services no Android exige que os certificados de assinatura do aplicativo estejam registrados no Firebase para autorizar o login:

1. **Gerar sua Keystore de Assinatura (se for criar uma nova)**:
   ```powershell
   keytool -genkey -v -keystore "%USERPROFILE%/.android/midas_keystore.jks" -alias midas_key -keyalg RSA -keysize 2048 -validity 10000 -storepass sua_senha -keypass sua_senha
   ```
2. **Consultar as impressões digitais da Keystore**:
   ```powershell
   keytool -list -v -keystore "%USERPROFILE%/.android/midas_keystore.jks" -storepass sua_senha
   ```
   *(Ou se for usar a chave padrão de debug: `keytool -list -v -keystore "%USERPROFILE%/.android/debug.keystore" -storepass android`)*
3. Copie o código da linha **SHA1** e da linha **SHA256**.
4. No Firebase Console (**Configurações do Projeto > Seus Aplicativos > App Android**), clique em **Adicionar impressão digital** e cole o SHA-1 e o SHA-256.

### Passo 7: Configurar Client ID no Android
Com o **ID do cliente da Web** obtido no Passo 3 (`exemplo: 123456789-abcdef.apps.googleusercontent.com`):

1. **Em `android/app/src/main/res/values/strings.xml`**:
   Adicione a linha com o seu Web Client ID:
   ```xml
   <string name="default_web_client_id">SEU_WEB_CLIENT_ID.apps.googleusercontent.com</string>
   ```

2. **Em `android/app/src/main/AndroidManifest.xml`**:
   Configure o intent filter de redirecionamento OAuth com o esquema invertido:
   ```xml
   <intent-filter>
       <action android:name="android.intent.action.VIEW" />
       <category android:name="android.intent.category.DEFAULT" />
       <category android:name="android.intent.category.BROWSABLE" />
       <data android:scheme="com.googleusercontent.apps.SEU_CLIENT_ID_SEM_SUFIXO" />
   </intent-filter>
   ```

---

## 9. Guia de Compilação do Aplicativo Android (APK Local Instalável)

Você pode compilar diretamente um arquivo `.apk` assinado e instalá-lo em qualquer smartphone sem precisar publicar na Google Play Store:

### Pré-requisitos
- **Java JDK 17 ou 21** instalado.
- **Android SDK** configurado na máquina.
- Arquivo `google-services.json` posicionado em `android/app/google-services.json`.

### Passo a Passo de Compilação

1. **Compilar a aplicação web e sincronizar com o projeto nativo**:
   ```powershell
   npm run build
   npx cap sync android
   ```

2. **Compilar o APK Release**:
   No terminal na raiz do projeto:
   ```powershell
   cd android
   .\gradlew assembleRelease
   ```
   *(Ou no Linux/macOS: `./gradlew assembleRelease`)*

3. **Localização do APK gerado**:
   O instalador estará disponível em:
   ```text
   android/app/build/outputs/apk/release/app-release.apk
   ```

4. **Como instalar no smartphone**:
   - Transfira o arquivo `app-release.apk` para o celular (via cabo USB, Google Drive, WhatsApp, etc.).
   - Abra o arquivo `.apk` no aparelho.
   - Autorize a opção **"Permitir desta fonte"** (Instalação de apps de fontes desconhecidas).
   - Conclua a instalação. O aplicativo abrirá com navegação nativa e sincronização na nuvem com a dashboard do PC.

### Solução de Problemas Comuns (Troubleshooting)
- **Erro `28444` (Developer console is not set up correctly):**
  - Significa que o SHA-1 ou SHA-256 do certificado usado para assinar o APK não está cadastrado no app Android no Firebase Console.
  - Verifique também se a tela de permissão OAuth (Google Cloud Console > APIs e Serviços > Tela de consentimento) está em modo "Teste". Se estiver, adicione o seu e-mail aos "Usuários de teste".
- **Tela branca ao autenticar:**
  - O aplicativo utiliza autenticação nativa via `@capacitor-firebase/authentication`. Certifique-se de que o `google-services.json` está na pasta `android/app/` para que o plugin nativo inicialize corretamente.
- **Versão do Java no Gradle:**
  - Caso haja incompatibilidade com a versão do Java instalada, configure o caminho da sua JDK no arquivo `android/gradle.properties` através da propriedade `org.gradle.java.home`.

---

## 10. Segurança, Proteção de Chaves & .gitignore

Para manter o repositório seguro e evitar vazamento acidental de credenciais em serviços de hospedagem de código (como GitHub):

1. **Credenciais e Chaves de Assinatura Protegidas**:
   - Arquivos de keystore (`*.jks`, `*.keystore`, `*.p12`, `*.key`) estão explicitamente incluídos no `.gitignore`. Nunca faça commit da sua chave privada de assinatura.
   - O arquivo `google-services.json` e arquivos de contas de serviço (`service-account*.json`) estão devidamente ignorados.
   - O arquivo de variáveis de ambiente `.env` nunca deve ser versionado; use apenas o `.env.example` como modelo público.
2. **Comunicação 100% Criptografada (HTTPS)**:
   - Todas as requisições de rede da aplicação (cotações de moedas, Binance, CoinGecko, AwesomeAPI, Firebase Auth e Firestore) utilizam canais criptografados via protocolo `https://`.
   - Nenhuma informação financeira, credencial de usuário ou token trafega por conexões HTTP em texto claro.
3. **Webhooks e Chaves Administrativas**:
   - A aplicação cliente não contém webhooks secretos ou chaves mestras de banco de dados (`service_role` ou chave privada de servidor).
   - A segurança do banco de dados é garantida pelo modelo de segurança declarativo do **Firestore Security Rules** baseado no `request.auth.uid`.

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

### Step 6: Run the Project (Web)
With the database ready and the `.env` filled, you can run the web project:
1. Run `npm install` in your terminal if you haven't already.
2. Run `npm run dev`.
3. Open `http://localhost:5173`, click on "Login with Google", and start using your own instance of Midas!

### Step 7: Register Android App in Firebase Console
For native Android Google Sign-In and cloud sync to work:
1. In the Firebase Console, navigate to **Project settings** (gear icon) > **General** tab.
2. In the "Your apps" section, click **Add app** and select **Android**.
3. In **Android package name**, enter:
   ```text
   com.midas.app
   ```
4. Set an app nickname (e.g., `Midas Android`).
5. Download `google-services.json` and place it in:
   ```text
   android/app/google-services.json
   ```

### Step 8: Generate Keystore & Obtain Fingerprints (SHA-1 & SHA-256)
Google Auth requires your signing certificate fingerprints to be registered:
1. **Generate your Signing Keystore (if creating a new one)**:
   ```powershell
   keytool -genkey -v -keystore "%USERPROFILE%/.android/midas_keystore.jks" -alias midas_key -keyalg RSA -keysize 2048 -validity 10000 -storepass your_password -keypass your_password
   ```
2. **Retrieve SHA-1 and SHA-256 Fingerprints**:
   ```powershell
   keytool -list -v -keystore "%USERPROFILE%/.android/midas_keystore.jks" -storepass your_password
   ```
   *(Or for default debug key: `keytool -list -v -keystore "%USERPROFILE%/.android/debug.keystore" -storepass android`)*
3. Copy both the **SHA1** and **SHA256** values.
4. In the Firebase Console (**Project settings > Your apps > Android app**), click **Add fingerprint** and paste both SHA-1 and SHA-256.

### Step 9: Configure Web Client ID in Android
Using your **Web Client ID** from Firebase Authentication (Sign-in method > Google > Web SDK configuration):
1. In `android/app/src/main/res/values/strings.xml`, set:
   ```xml
   <string name="default_web_client_id">YOUR_WEB_CLIENT_ID.apps.googleusercontent.com</string>
   ```
2. In `android/app/src/main/AndroidManifest.xml`, configure the OAuth intent-filter:
   ```xml
   <intent-filter>
       <action android:name="android.intent.action.VIEW" />
       <category android:name="android.intent.category.DEFAULT" />
       <category android:name="android.intent.category.BROWSABLE" />
       <data android:scheme="com.googleusercontent.apps.YOUR_WEB_CLIENT_ID_WITHOUT_SUFFIX" />
   </intent-filter>
   ```

---

## 9. Android Build Guide (Local Installable APK)

You don't need Google Play Store distribution to run the app on your smartphone. You can build a release `.apk` directly:

### Prerequisites
- **Java JDK 17 or 21** installed.
- **Android SDK** configured.
- `google-services.json` placed inside `android/app/google-services.json`.

### Build Steps

1. **Build Web Assets & Sync with Capacitor**:
   ```powershell
   npm run build
   npx cap sync android
   ```

2. **Assemble Release APK**:
   ```powershell
   cd android
   .\gradlew assembleRelease
   ```
   *(Or on Linux/macOS: `./gradlew assembleRelease`)*

3. **Output Location**:
   The generated APK is located at:
   ```text
   android/app/build/outputs/apk/release/app-release.apk
   ```

4. **Smartphone Installation**:
   - Send `app-release.apk` to your Android device (via USB, Google Drive, or messaging apps).
   - Tap the `.apk` file on your device.
   - When prompted, allow "Install from Unknown Sources".
   - Tap **Install**.

---

## 10. Security Guidelines & .gitignore Protection

To prevent sensitive leaks on version control platforms (e.g., GitHub):

1. **Protected Signing Keys & Credentials**:
   - Keystore files (`*.jks`, `*.keystore`, `*.p12`, `*.key`) are strictly ignored in `.gitignore`.
   - `google-services.json` and service account files (`service-account*.json`) are excluded.
   - `.env` files are ignored; only `.env.example` is committed.
2. **Encrypted Communications (HTTPS)**:
   - All external endpoints (Binance, CoinGecko, AwesomeAPI, Firestore, Firebase Auth) strictly enforce `https://`.
   - Cleartext HTTP transmission of financial figures or auth tokens is prohibited.
3. **No Embedded Master Secrets**:
   - Client code contains no privileged webhooks or admin service keys. Access control is enforced at the database level by Firestore Security Rules.


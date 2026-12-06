@echo off
setlocal enabledelayedexpansion
title Instalador e Configurador - Projeto Midas

echo ===================================================================
echo             CONFIGURADOR DE AMBIENTE - PROJETO MIDAS
echo ===================================================================
echo.
echo Este assistente vai preparar seu computador para rodar o Projeto Midas:
echo  1. Localizar ou instalar o Node.js LTS em qualquer disco.
echo  2. Baixar e instalar todas as bibliotecas necessarias com npm install.
echo  3. Criar os atalhos com o logo oficial do Projeto Midas.
echo.
pause

set "NODE_DIR="

:: 1. Tentar ler do Registro oficial do Windows
for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\Node.js" /v InstallPath 2^>nul') do (
    if exist "%%~b\node.exe" set "NODE_DIR=%%~b"
)
if not defined NODE_DIR (
    for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\WOW6432Node\Node.js" /v InstallPath 2^>nul') do (
        if exist "%%~b\node.exe" set "NODE_DIR=%%~b"
    )
)
if not defined NODE_DIR (
    for /f "tokens=2*" %%a in ('reg query "HKCU\SOFTWARE\Node.js" /v InstallPath 2^>nul') do (
        if exist "%%~b\node.exe" set "NODE_DIR=%%~b"
    )
)

:: 2. Se nao achou no registro, testar comando direto no PATH
if not defined NODE_DIR (
    where node.exe >nul 2>nul
    if %errorlevel% equ 0 (
        for /f "delims=" %%i in ('where node.exe') do (
            set "NODE_DIR=%%~dpi"
        )
    )
)

:: 3. Varredura em todas as letras de discos
if not defined NODE_DIR (
    for %%d in (C D E F G H I J K L M N O P Q R S T U V W X Y Z) do (
        if not defined NODE_DIR if exist "%%d:\Novos Programas\NodeJS\node.exe" set "NODE_DIR=%%d:\Novos Programas\NodeJS"
        if not defined NODE_DIR if exist "%%d:\Program Files\nodejs\node.exe" set "NODE_DIR=%%d:\Program Files\nodejs"
        if not defined NODE_DIR if exist "%%d:\Program Files (x86)\nodejs\node.exe" set "NODE_DIR=%%d:\Program Files (x86)\nodejs"
        if not defined NODE_DIR if exist "%%d:\NodeJS\node.exe" set "NODE_DIR=%%d:\NodeJS"
    )
)

if not defined NODE_DIR (
    if exist "%LOCALAPPDATA%\Programs\node\node.exe" set "NODE_DIR=%LOCALAPPDATA%\Programs\node"
)

:: 4. Se nao estiver instalado (computador recem-formatado)
if not defined NODE_DIR (
    echo [1/3] Node.js nao encontrado neste computador. Baixando versao LTS oficial...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $dest = Join-Path $env:TEMP 'node-lts.msi'; Invoke-WebRequest -Uri 'https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi' -OutFile $dest; Start-Process msiexec.exe -ArgumentList '/i', $dest, '/passive' -Wait"
    
    for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\Node.js" /v InstallPath 2^>nul') do (
        if exist "%%~b\node.exe" set "NODE_DIR=%%~b"
    )
    if not defined NODE_DIR (
        if exist "C:\Program Files\nodejs\node.exe" set "NODE_DIR=C:\Program Files\nodejs"
    )
)

if not defined NODE_DIR (
    echo [!] Nao foi possivel concluir a instalacao automatica do Node.js.
    pause
    exit /b
)

echo [1/3] Node.js detectado com sucesso em: "!NODE_DIR!"
set "PATH=!NODE_DIR!;%APPDATA%\npm;%PATH%"

:: 5. Instalar dependencias
echo.
echo [2/3] Instalando e atualizando dependencias com npm install...
call npm install
if !errorlevel! neq 0 (
    echo [!] Ocorreu um erro no npm install.
    pause
    exit /b
)

:: 6. Criar atalhos com icone do Projeto Midas
echo.
echo [3/3] Criando atalhos com o logo do Projeto Midas...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0criar-atalhos.ps1"

echo.
echo ===================================================================
echo [CONCLUIDO COM SUCESSO]
echo O ambiente esta pronto e os atalhos com o icone do Projeto Midas
echo foram criados na Área de Trabalho e na pasta do projeto!
echo ===================================================================
echo.
pause

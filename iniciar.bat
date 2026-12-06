@echo off
setlocal enabledelayedexpansion
title Projeto Midas - Inicializador

echo ========================================================
echo                 INICIALIZADOR PROJETO MIDAS
echo ========================================================
echo.

set "NODE_DIR="

:: 1. Tentar ler do Registro oficial do Windows (funciona em QUALQUER disco ou pasta)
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

:: 3. Se ainda nao achou, varredura em todas as letras de discos
if not defined NODE_DIR (
    for %%d in (C D E F G H I J K L M N O P Q R S T U V W X Y Z) do (
        if not defined NODE_DIR if exist "%%d:\Novos Programas\NodeJS\node.exe" set "NODE_DIR=%%d:\Novos Programas\NodeJS"
        if not defined NODE_DIR if exist "%%d:\Program Files\nodejs\node.exe" set "NODE_DIR=%%d:\Program Files\nodejs"
        if not defined NODE_DIR if exist "%%d:\Program Files (x86)\nodejs\node.exe" set "NODE_DIR=%%d:\Program Files (x86)\nodejs"
        if not defined NODE_DIR if exist "%%d:\Arquivos de Programas\nodejs\node.exe" set "NODE_DIR=%%d:\Arquivos de Programas\nodejs"
        if not defined NODE_DIR if exist "%%d:\NodeJS\node.exe" set "NODE_DIR=%%d:\NodeJS"
    )
)

if not defined NODE_DIR (
    if exist "%LOCALAPPDATA%\Programs\node\node.exe" set "NODE_DIR=%LOCALAPPDATA%\Programs\node"
)

:: 4. Se nao estiver instalado (ex: computador recem-formatado)
if not defined NODE_DIR (
    echo [!] Node.js nao encontrado neste computador.
    echo.
    echo Baixando e instalando o Node.js LTS oficial automaticamente...
    echo Aguarde alguns instantes...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $dest = Join-Path $env:TEMP 'node-lts.msi'; Invoke-WebRequest -Uri 'https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi' -OutFile $dest; Start-Process msiexec.exe -ArgumentList '/i', $dest, '/passive' -Wait"
    
    :: Reconsultar registro apos instalacao
    for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\Node.js" /v InstallPath 2^>nul') do (
        if exist "%%~b\node.exe" set "NODE_DIR=%%~b"
    )
    if not defined NODE_DIR (
        if exist "C:\Program Files\nodejs\node.exe" set "NODE_DIR=C:\Program Files\nodejs"
    )
)

if not defined NODE_DIR (
    echo [!] Nao foi possivel concluir a instalacao automatica do Node.js.
    echo Por favor, instale o Node.js em: https://nodejs.org
    pause
    exit /b
)

echo [*] Node.js detectado com sucesso em: "!NODE_DIR!"
set "PATH=!NODE_DIR!;%APPDATA%\npm;%PATH%"

:: 5. Instalar dependencias se nao existirem
if not exist "node_modules\" (
    echo.
    echo [*] Instalando dependencias do projeto com npm install...
    call npm install
    if !errorlevel! neq 0 (
        echo [!] Ocorreu um erro ao instalar dependencias.
        pause
        exit /b
    )
)

:: 6. Iniciar o servidor e abrir no navegador
echo.
echo ========================================================
echo Iniciando o servidor do Projeto Midas...
echo O navegador abrira automaticamente.
echo ========================================================
echo.
call npm run dev -- --open

pause

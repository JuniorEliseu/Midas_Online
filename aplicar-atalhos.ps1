$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$icoPath = Join-Path $scriptDir "public\midas.ico"
$targetBat = Join-Path $scriptDir "Iniciar Projeto Midas.bat"

$desktopPath = [System.Environment]::GetFolderPath('Desktop')
$shortcutDesktop = Join-Path $desktopPath "Projeto Midas.lnk"
$shortcutFolder = Join-Path $scriptDir "Projeto Midas.lnk"

# Remove atalhos antigos para forçar o Windows a recriar do zero
Remove-Item $shortcutDesktop -Force -ErrorAction SilentlyContinue
Remove-Item $shortcutFolder -Force -ErrorAction SilentlyContinue

Start-Sleep -Milliseconds 200

$wsh = New-Object -ComObject WScript.Shell

# 1. Atalho na Área de Trabalho
$sc1 = $wsh.CreateShortcut($shortcutDesktop)
$sc1.TargetPath = $targetBat
$sc1.WorkingDirectory = $scriptDir
$sc1.Description = "Sistema Midas - Planejamento Financeiro e Patrimonio"
$sc1.IconLocation = "$icoPath, 0"
$sc1.Save()

# 2. Atalho na pasta do projeto
$sc2 = $wsh.CreateShortcut($shortcutFolder)
$sc2.TargetPath = $targetBat
$sc2.WorkingDirectory = $scriptDir
$sc2.Description = "Sistema Midas - Planejamento Financeiro e Patrimonio"
$sc2.IconLocation = "$icoPath, 0"
$sc2.Save()

Write-Host "Atalhos recriados com sucesso com o novo midas.ico multi-resolucao!"

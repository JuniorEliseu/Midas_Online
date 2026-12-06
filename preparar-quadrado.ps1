Add-Type -AssemblyName System.Drawing

$srcPath = Resolve-Path "public\logo.png"
$destPath = Join-Path (Get-Location) "public\logo-quadrado.png"

$src = [System.Drawing.Bitmap]::FromFile($srcPath)

# Tamanho do canvas quadrado: 512x512
$size = 512
$dest = New-Object System.Drawing.Bitmap $size, $size

$g = [System.Drawing.Graphics]::FromImage($dest)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$g.Clear([System.Drawing.Color]::Transparent)

# Margem de respiro de 5% para o logo não encostar na borda do ícone
$targetSize = $size * 0.90
$scale = [Math]::Min($targetSize / $src.Width, $targetSize / $src.Height)
$newW = [int]($src.Width * $scale)
$newH = [int]($src.Height * $scale)
$posX = [int](($size - $newW) / 2)
$posY = [int](($size - $newH) / 2)

$g.DrawImage($src, $posX, $posY, $newW, $newH)

$g.Dispose()
$src.Dispose()

$dest.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
$dest.Dispose()

Write-Host "logo-quadrado.png gerado com sucesso em 512x512!"

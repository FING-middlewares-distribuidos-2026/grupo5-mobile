Add-Type -AssemblyName System.Drawing

$assetDir = Join-Path $PSScriptRoot '..\assets\images'
$assetDir = [System.IO.Path]::GetFullPath($assetDir)

function Save-PlazaIcon($name, $background, $markColor) {
  $bitmap = [System.Drawing.Bitmap]::new(1024, 1024)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $graphics.Clear($background)

  $brush = [System.Drawing.SolidBrush]::new($markColor)
  $font = [System.Drawing.Font]::new('Segoe UI', 580, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $graphics.DrawString('p', $font, $brush, 280, 80)
  $graphics.FillEllipse($brush, 700, 687, 104, 104)

  $bitmap.Save((Join-Path $assetDir $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $font.Dispose()
  $brush.Dispose()
  $graphics.Dispose()
  $bitmap.Dispose()
}

$purple = [System.Drawing.ColorTranslator]::FromHtml('#6D28D9')
$white = [System.Drawing.Color]::White
$black = [System.Drawing.Color]::Black
$transparent = [System.Drawing.Color]::Transparent

Save-PlazaIcon 'icon.png' $purple $white
Save-PlazaIcon 'android-icon-foreground.png' $transparent $white
Save-PlazaIcon 'android-icon-monochrome.png' $transparent $black
Save-PlazaIcon 'splash-icon.png' $transparent $white

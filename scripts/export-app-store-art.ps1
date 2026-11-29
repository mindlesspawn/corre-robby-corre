param(
  [Parameter(Mandatory = $true)][string]$HeaderSource,
  [Parameter(Mandatory = $true)][string]$SearchSource
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot = Split-Path -Parent $PSScriptRoot
$outputDirectory = Join-Path $projectRoot 'store/artwork'
$reviewDirectory = Join-Path $projectRoot 'build/app-store-art-review'
New-Item -ItemType Directory -Force -Path $outputDirectory, $reviewDirectory | Out-Null

function Export-StoreImage($Source, $Name, $Width, $Height, $SafeX, $SafeY, $SafeWidth, $SafeHeight) {
  $sourceImage = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $Source).Path)
  $outputImage = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $graphics = [System.Drawing.Graphics]::FromImage($outputImage)
  $attributes = New-Object System.Drawing.Imaging.ImageAttributes
  try {
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $attributes.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
    $destination = New-Object System.Drawing.Rectangle(0, 0, $Width, $Height)
    $graphics.DrawImage($sourceImage, $destination, 0, 0, $sourceImage.Width, $sourceImage.Height, [System.Drawing.GraphicsUnit]::Pixel, $attributes)
    $outputPath = Join-Path $outputDirectory $Name
    $outputImage.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $safeRectangle = New-Object System.Drawing.Rectangle($SafeX, $SafeY, $SafeWidth, $SafeHeight)
    $safeCrop = $outputImage.Clone($safeRectangle, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    try {
      $safeCrop.Save((Join-Path $reviewDirectory $Name), [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $safeCrop.Dispose()
    }
    [pscustomobject]@{
      File = $outputPath
      Width = $Width
      Height = $Height
      Format = 'Opaque 8-bit RGB PNG'
      SourceWidth = $sourceImage.Width
      SourceHeight = $sourceImage.Height
      SHA256 = (Get-FileHash -LiteralPath $outputPath -Algorithm SHA256).Hash.ToLowerInvariant()
    }
  } finally {
    $attributes.Dispose()
    $graphics.Dispose()
    $outputImage.Dispose()
    $sourceImage.Dispose()
  }
}

# Apple's header safe area is exact; the search rectangle is scaled from
# the published 3840x2560 template to the accepted 1920x1280 size.
Export-StoreImage $HeaderSource 'app-store-header.png' 3840 1646 1097 493 1646 661
Export-StoreImage $SearchSource 'app-store-search.png' 1920 1280 418 383 1084 514

# Mechanical launcher/splash exports of the approved four-character icon.
# Run from any directory using PowerShell on Windows. No new artwork is generated.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$projectDir = Split-Path -Parent $PSScriptRoot
$resDir = Join-Path $projectDir 'android/app/src/main/res'
$source = [System.Drawing.Image]::FromFile((Join-Path $projectDir 'public/icon-512.png'))
function Export-Art($path, [int]$width, [int]$height, [double]$fraction, $background) {
    $bitmap = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
        $graphics.Clear($background)
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $size = [int]([Math]::Min($width, $height) * $fraction)
        $graphics.DrawImage($source, [int](($width-$size)/2), [int](($height-$size)/2), $size, $size)
        $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $bitmap.Dispose() }
}
try {
    $sky = [System.Drawing.ColorTranslator]::FromHtml('#9AD8FF')
    foreach ($entry in @{mdpi=1;hdpi=1.5;xhdpi=2;xxhdpi=3;xxxhdpi=4}.GetEnumerator()) {
        $folder = Join-Path $resDir "mipmap-$($entry.Key)"
        $size = [int](48*$entry.Value)
        Export-Art (Join-Path $folder 'ic_launcher.png') $size $size 1 $sky
        Export-Art (Join-Path $folder 'ic_launcher_round.png') $size $size 1 $sky
        # Keep the faces inside the circular/squircle mask on different launchers.
        $adaptiveSize = [int](108*$entry.Value)
        Export-Art (Join-Path $folder 'ic_launcher_foreground.png') $adaptiveSize $adaptiveSize 0.64 ([System.Drawing.Color]::Transparent)
    }
    # Replace every template splash with the approved artwork; Android 12+ uses the themed icon.
    foreach ($file in Get-ChildItem -LiteralPath $resDir -Recurse -File -Filter 'splash.png') {
        $old = [System.Drawing.Image]::FromFile($file.FullName)
        $w = $old.Width; $h = $old.Height; $old.Dispose()
        Export-Art $file.FullName $w $h 0.38 $sky
    }
} finally { $source.Dispose() }

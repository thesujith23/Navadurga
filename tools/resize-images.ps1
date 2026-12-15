Add-Type -AssemblyName System.Drawing
$dir = Join-Path $PSScriptRoot "..\assets\img"
$files = Get-ChildItem -Path $dir -Filter *.jpg
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object System.Drawing.Imaging.EncoderParameters(1)
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]80)

foreach ($f in $files) {
  $src = [System.Drawing.Image]::FromFile($f.FullName)
  if ($src.Width -le 1280 -and $f.Length -lt 400KB) { $src.Dispose(); Write-Output "$($f.Name) skipped (already small)"; continue }
  $w = [math]::Min(1280, $src.Width)
  $h = [int]([math]::Round($src.Height * ($w / $src.Width)))
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($src, 0, 0, $w, $h)
  $g.Dispose()
  $src.Dispose()
  $tmp = "$($f.FullName).tmp"
  $bmp.Save($tmp, $codec, $params)
  $bmp.Dispose()
  Move-Item -Force $tmp $f.FullName
  Write-Output "$($f.Name) -> ${w}x${h} $([math]::Round((Get-Item $f.FullName).Length / 1KB)) KB"
}

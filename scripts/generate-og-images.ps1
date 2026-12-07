param(
  [Parameter(Mandatory = $true)]
  [string]$ManifestPath
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath {
  param(
    [float]$X,
    [float]$Y,
    [float]$W,
    [float]$H,
    [float]$R
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $R * 2
  $path.AddArc($X, $Y, $d, $d, 180, 90)
  $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
  $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
  $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-RoundedRect {
  param(
    [System.Drawing.Graphics]$G,
    [float]$X,
    [float]$Y,
    [float]$W,
    [float]$H,
    [float]$R,
    [System.Drawing.Brush]$FillBrush = $null,
    [System.Drawing.Pen]$StrokePen = $null
  )
  $path = New-RoundedRectPath -X $X -Y $Y -W $W -H $H -R $R
  if ($null -ne $FillBrush) {
    $G.FillPath($FillBrush, $path)
  }
  if ($null -ne $StrokePen) {
    $G.DrawPath($StrokePen, $path)
  }
  $path.Dispose()
}

$manifestJson = Get-Content -Path $ManifestPath -Raw -Encoding UTF8
$cards = $manifestJson | ConvertFrom-Json

# Shared fonts & brushes
$fontFamily = "Segoe UI"
$monoFamily = "Consolas"

$fBrand = New-Object System.Drawing.Font($fontFamily, 20, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fPill = New-Object System.Drawing.Font($fontFamily, 15, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fCategory = New-Object System.Drawing.Font($fontFamily, 14, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fTitleLg = New-Object System.Drawing.Font($fontFamily, 46, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fTitleMd = New-Object System.Drawing.Font($fontFamily, 38, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fSubtitle = New-Object System.Drawing.Font($fontFamily, 22, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fFooter = New-Object System.Drawing.Font($fontFamily, 17, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

$fCardHead = New-Object System.Drawing.Font($fontFamily, 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMetricLabel = New-Object System.Drawing.Font($fontFamily, 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMetricVal = New-Object System.Drawing.Font($fontFamily, 24, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMetricValMd = New-Object System.Drawing.Font($fontFamily, 19, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMetricValSm = New-Object System.Drawing.Font($fontFamily, 16, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMetricSub = New-Object System.Drawing.Font($fontFamily, 15, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fMono = New-Object System.Drawing.Font($monoFamily, 17, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fMonoSm = New-Object System.Drawing.Font($monoFamily, 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fCta = New-Object System.Drawing.Font($fontFamily, 17, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

$bWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$bSlate200 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(226, 232, 240))
$bSlate300 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(203, 213, 225))
$bSlate400 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(148, 163, 184))
$bSlate500 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(100, 116, 139))
$bSlate900 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15, 23, 42))
$bCardBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255))
$bCardTint = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(241, 245, 249))
$bBlue900 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 58, 138))
$bBlue600 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(37, 99, 235))
$bBlue100 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(219, 234, 254))
$bEmeraldBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 185, 129))
$bEmeraldDark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(6, 95, 70))
$bEmeraldLight = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(209, 250, 229))
$bAmberBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 64, 175))
$bAmberText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(253, 224, 71))
$bShadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(75, 2, 6, 23))
$bGlowBlue = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(45, 59, 130, 246))
$bGlowTeal = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(35, 16, 185, 129))

$pGrid = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(22, 255, 255, 255), 1)
$pCardBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(203, 213, 225), 1.5)
$pDivider = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(226, 232, 240), 1.5)
$pPillBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 147, 197, 253), 1.2)

$sfWrap = New-Object System.Drawing.StringFormat
$sfWrap.Trimming = [System.Drawing.StringTrimming]::EllipsisWord
$sfCenter = New-Object System.Drawing.StringFormat
$sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
$sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center

$count = 0
foreach ($card in $cards) {
  $outDir = Split-Path -Path $card.outputPath -Parent
  if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  }

  $bmp = New-Object System.Drawing.Bitmap(1200, 630, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

  # Background gradient
  $bgRect = New-Object System.Drawing.Rectangle(0, 0, 1200, 630)
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $bgRect,
    [System.Drawing.Color]::FromArgb(11, 18, 36),
    [System.Drawing.Color]::FromArgb(23, 45, 108),
    25
  )
  $g.FillRectangle($bgBrush, $bgRect)
  $bgBrush.Dispose()

  # Subtle ambient glows + grid lines
  $g.FillEllipse($bGlowBlue, -120, -140, 560, 560)
  $g.FillEllipse($bGlowTeal, 780, 320, 540, 540)
  for ($gx = 60; $gx -lt 1200; $gx += 60) {
    $g.DrawLine($pGrid, $gx, 0, $gx, 630)
  }
  for ($gy = 60; $gy -lt 630; $gy += 60) {
    $g.DrawLine($pGrid, 0, $gy, 1200, $gy)
  }

  # Top accent bar
  $g.FillRectangle($bEmeraldBg, 0, 0, 1200, 6)

  # Brand lockup (top-left, safe zone x=64, y=56)
  Draw-RoundedRect -G $g -X 64 -Y 56 -W 44 -H 44 -R 10 -FillBrush $bBlue600
  # Simple document check icon inside brand mark
  $g.FillRectangle($bWhite, 76, 66, 20, 24)
  $g.FillEllipse($bEmeraldBg, 88, 80, 14, 14)

  $g.DrawString("SarkariFormat", $fBrand, $bWhite, 120, 64)

  # Privacy pill
  Draw-RoundedRect -G $g -X 292 -Y 60 -W 232 -H 34 -R 17 -FillBrush $bAmberBg -StrokePen $pPillBorder
  $g.DrawString("100% PRIVATE • IN-BROWSER", $fCategory, $bEmeraldLight, 308, 68)

  # Category pill (snug width measured from actual text)
  $catText = ([string]$card.category).ToUpperInvariant()
  $catSize = $g.MeasureString($catText, $fCategory)
  $catWidth = [Math]::Max(130, [Math]::Min(460, $catSize.Width + 32))
  Draw-RoundedRect -G $g -X 64 -Y 134 -W $catWidth -H 32 -R 8 -FillBrush $bBlue900 -StrokePen $pPillBorder
  $g.DrawString($catText, $fCategory, $bAmberText, 80, 141)

  # Headline (auto-sized for long titles so zero clipping)
  $headline = [string]$card.title
  $titleFont = if ($headline.Length -gt 38) { $fTitleMd } else { $fTitleLg }
  $titleRect = New-Object System.Drawing.RectangleF(64, 184, 650, 190)
  $g.DrawString($headline, $titleFont, $bWhite, $titleRect, $sfWrap)

  # Measure title height to place subtitle neatly below it
  $measuredTitle = $g.MeasureString($headline, $titleFont, 650, $sfWrap)
  $subY = [Math]::Min(376, 184 + $measuredTitle.Height + 18)
  $subRect = New-Object System.Drawing.RectangleF(64, $subY, 640, 120)
  $g.DrawString([string]$card.subtitle, $fSubtitle, $bSlate300, $subRect, $sfWrap)

  # Bottom trust footer
  $g.DrawString([string]$card.footer, $fFooter, $bSlate400, 64, 542)

  # Right-hand Spec Card (safe margin x=748, w=388, y=64, h=502)
  Draw-RoundedRect -G $g -X 756 -Y 74 -W 388 -H 502 -R 20 -FillBrush $bShadow
  Draw-RoundedRect -G $g -X 748 -Y 64 -W 388 -H 502 -R 20 -FillBrush $bCardBg -StrokePen $pCardBorder

  # Card top header band
  Draw-RoundedRect -G $g -X 768 -Y 84 -W 348 -H 42 -R 10 -FillBrush $bCardTint
  $g.DrawString([string]$card.cardHeader, $fCardHead, $bBlue900, 784, 97)

  # Metric 1: Dimensions (auto-scale font so long labels stay inside 336px card width)
  $g.DrawString([string]$card.metric1Label, $fMetricLabel, $bSlate500, 774, 148)
  $m1Text = [string]$card.metric1Value
  $m1Font = $fMetricVal
  if ($g.MeasureString($m1Text, $fMetricVal).Width -gt 336) {
    $m1Font = if ($g.MeasureString($m1Text, $fMetricValMd).Width -le 336) { $fMetricValMd } else { $fMetricValSm }
  }
  $m1Rect = New-Object System.Drawing.RectangleF(774, 170, 336, 34)
  $g.DrawString($m1Text, $m1Font, $bSlate900, $m1Rect, $sfWrap)
  $m1SubRect = New-Object System.Drawing.RectangleF(774, 206, 336, 24)
  $g.DrawString([string]$card.metric1Sub, $fMetricSub, $bSlate500, $m1SubRect, $sfWrap)
  $g.DrawLine($pDivider, 774, 236, 1110, 236)

  # Metric 2: File size badge
  $g.DrawString([string]$card.metric2Label, $fMetricLabel, $bSlate500, 774, 252)
  $m2Text = [string]$card.metric2Value
  $m2PillW = [Math]::Max(180, [Math]::Min(336, $g.MeasureString($m2Text, $fMetricVal).Width + 32))
  Draw-RoundedRect -G $g -X 774 -Y 276 -W $m2PillW -H 40 -R 10 -FillBrush $bEmeraldLight
  $g.DrawString($m2Text, $fMetricVal, $bEmeraldDark, 788, 282)
  $g.DrawLine($pDivider, 774, 334, 1110, 334)

  # Metric 3: Format & DPI
  $g.DrawString([string]$card.metric3Label, $fMetricLabel, $bSlate500, 774, 350)
  $m3Rect = New-Object System.Drawing.RectangleF(774, 372, 336, 34)
  $g.DrawString([string]$card.metric3Value, $fMetricVal, $bSlate900, $m3Rect, $sfWrap)
  $g.DrawLine($pDivider, 774, 416, 1110, 416)

  # Metric 4: Auto Filename / Portal (auto-scale monospace font for dual filenames)
  $g.DrawString([string]$card.metric4Label, $fMetricLabel, $bSlate500, 774, 430)
  $m4Text = [string]$card.metric4Value
  $m4Font = if ($g.MeasureString($m4Text, $fMono).Width -le 336) { $fMono } else { $fMonoSm }
  $monoRect = New-Object System.Drawing.RectangleF(774, 452, 336, 36)
  $g.DrawString($m4Text, $m4Font, $bBlue900, $monoRect, $sfWrap)

  # Bottom CTA button inside card
  $ctaRect = New-Object System.Drawing.RectangleF(774, 496, 336, 48)
  Draw-RoundedRect -G $g -X 774 -Y 496 -W 336 -H 48 -R 12 -FillBrush $bBlue900
  $ctaLabel = "Resize & Compress Free " + [char]0x2192
  $g.DrawString($ctaLabel, $fCta, $bWhite, $ctaRect, $sfCenter)

  $bmp.Save($card.outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  $count++
}

Write-Output "Rendered $count Open Graph PNG images (1200x630)."

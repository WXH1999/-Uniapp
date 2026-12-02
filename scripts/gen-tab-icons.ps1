Add-Type -AssemblyName System.Drawing

$dir = Join-Path (Split-Path $PSScriptRoot -Parent) "src\static\tab"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

function Save-Icon([string]$name, [bool]$active, [scriptblock]$draw) {
  $size = 81
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)
  $color = if ($active) {
    [System.Drawing.Color]::FromArgb(255, 15, 107, 74)
  } else {
    [System.Drawing.Color]::FromArgb(255, 122, 136, 130)
  }
  $pen = New-Object System.Drawing.Pen $color, 5.2
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  & $draw $g $pen $color $active
  $pen.Dispose()
  $path = Join-Path $dir $name
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

$homeDraw = {
  param($g, $pen, $color, $active)
  # 麻将牌面外框 + 运势星芒点
  $rect = New-Object System.Drawing.Rectangle 20, 14, 41, 53
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = 16
  $path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
  $path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
  $path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
  $path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  if ($active) {
    $fill = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(28, 15, 107, 74))
    $g.FillPath($fill, $path)
    $fill.Dispose()
  }
  $g.DrawPath($pen, $path)
  $brush = New-Object System.Drawing.SolidBrush $color
  $g.FillEllipse($brush, 35, 34, 11, 11)
  $brush.Dispose()
  $path.Dispose()
}

$matchDraw = {
  param($g, $pen, $color, $active)
  # 四方牌桌 + 四座圆点
  $tableRect = New-Object System.Drawing.Rectangle 24, 24, 33, 33
  if ($active) {
    $fill = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(30, 15, 107, 74))
    $g.FillRectangle($fill, $tableRect)
    $fill.Dispose()
  }
  $thinPen = New-Object System.Drawing.Pen $color, 4.4
  $thinPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawRectangle($thinPen, $tableRect)
  $thinPen.Dispose()
  $brush = New-Object System.Drawing.SolidBrush $color
  $g.FillEllipse($brush, 36, 11, 9, 9)
  $g.FillEllipse($brush, 36, 61, 9, 9)
  $g.FillEllipse($brush, 11, 36, 9, 9)
  $g.FillEllipse($brush, 61, 36, 9, 9)
  $brush.Dispose()
}

$mineDraw = {
  param($g, $pen, $color, $active)
  if ($active) {
    $fill = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(28, 15, 107, 74))
    $g.FillEllipse($fill, 29, 15, 23, 23)
    $fill.Dispose()
  }
  $g.DrawEllipse($pen, 29, 15, 23, 23)
  $g.DrawArc($pen, 18, 43, 45, 34, 198, 144)
}

Save-Icon "home.png" $false $homeDraw
Save-Icon "home-active.png" $true $homeDraw
Save-Icon "match.png" $false $matchDraw
Save-Icon "match-active.png" $true $matchDraw
Save-Icon "mine.png" $false $mineDraw
Save-Icon "mine-active.png" $true $mineDraw
Write-Output "ok"

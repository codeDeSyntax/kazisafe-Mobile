# Rasterize the repository's simple shield mark for Android/Expo launcher metadata.
Add-Type -AssemblyName System.Drawing
$appRoot = Split-Path -Parent $PSScriptRoot
$outputPath = Join-Path $appRoot 'assets\brand\concomp-icon.png'
$bitmap = New-Object System.Drawing.Bitmap 1024,1024
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#3dcbc0'))
$pen = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#051110')),36
$pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$shield = New-Object System.Drawing.Drawing2D.GraphicsPath
$shield.AddLines([System.Drawing.PointF[]]@([System.Drawing.PointF]::new(512,180),[System.Drawing.PointF]::new(780,280),[System.Drawing.PointF]::new(740,600)))
$shield.AddBezier(740,600,680,760,600,800,512,840)
$shield.AddBezier(512,840,424,800,344,760,284,600)
$shield.AddLine(284,600,244,280)
$shield.CloseFigure()
$graphics.DrawPath($pen,$shield)
$pen.Width = 42
$graphics.DrawLines($pen,[System.Drawing.PointF[]]@([System.Drawing.PointF]::new(380,505),[System.Drawing.PointF]::new(475,600),[System.Drawing.PointF]::new(655,400)))
$bitmap.Save($outputPath,[System.Drawing.Imaging.ImageFormat]::Png)
$shield.Dispose()
$pen.Dispose()
$graphics.Dispose()
$bitmap.Dispose()
Write-Output $outputPath

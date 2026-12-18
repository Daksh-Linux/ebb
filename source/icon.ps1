$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Split-Path -Parent $PSScriptRoot
$images=@()
foreach($size in @(16,24,32,44,48,50,64,128,150,256)){
  $im=[Drawing.Bitmap]::new($size,$size)
  $g=[Drawing.Graphics]::FromImage($im)
  $g.SmoothingMode='AntiAlias'
  $g.ScaleTransform($size/256.0,$size/256.0)
  $circle=[Drawing.Drawing2D.GraphicsPath]::new()
  $circle.AddEllipse(3,3,250,250)
  $gradient=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Point]::new(30,0),[Drawing.Point]::new(170,236),[Drawing.Color]::FromArgb(69,108,222),[Drawing.Color]::FromArgb(18,30,84))
  $g.FillPath($gradient,$circle)
  $g.SetClip($circle)
  $sun=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(255,202,155))
  $g.FillEllipse($sun,130,48,61,61)
  $foam=[Drawing.Drawing2D.GraphicsPath]::new()
  $foam.AddBezier(-8,144,91,16,150,200,267,92)
  $foam.AddBezier(267,92,175,242,104,69,-8,168)
  $g.FillPath([Drawing.Brushes]::White,$foam)
  $foam.Reset()
  $foam.AddBezier(0,201,83,103,167,254,270,136)
  $foam.AddBezier(270,136,173,303,103,159,0,220)
  $ice=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(119,212,239))
  $g.FillPath($ice,$foam)
  $stream=[IO.MemoryStream]::new()
  $im.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
  $images+= [PSCustomObject]@{size=$size;data=$stream.ToArray()}
  if($size -in @(16,32,44,48,50,128,150)){[IO.File]::WriteAllBytes("$root\app\ebb$size.png",$stream.ToArray())}
  foreach($item in @($im,$g,$gradient,$foam,$ice,$sun,$stream,$circle)){$item.Dispose()}
}
$bw=[IO.BinaryWriter]::new([IO.File]::Create("$PSScriptRoot\ebb.ico"))
$bw.Write([uint16]0);$bw.Write([uint16]1);$bw.Write([uint16]$images.Count)
$pos=6+16*$images.Count
foreach($item in $images){
  $dim=$item.size%256
  $bw.Write([byte[]]@($dim,$dim,0,0,1,0,32,0));$bw.Write([int]$item.data.Length);$bw.Write([int]$pos)
  $pos+=$item.data.Length
}
foreach($item in $images){$bw.Write($item.data)}
$bw.Dispose()


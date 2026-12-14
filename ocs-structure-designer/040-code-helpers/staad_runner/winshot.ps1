# Capture the STAAD.Pro main window to a PNG (PrintWindow, works while partly occluded).
# Usage: powershell -STA -File winshot.ps1 -Out C:\path\shot.png
param(
  [Parameter(Mandatory = $true)][string]$Out,
  [string]$Crop = "238,210,800,775"   # x,y,w,h of the structure pane inside the main window; "" = whole window
)

Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
}
'@

$p = Get-Process -Name Bentley.Staad -ErrorAction Stop | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $p) { throw "STAAD.Pro window not found" }
[Win]::ShowWindow($p.MainWindowHandle, 9) | Out-Null   # SW_RESTORE if minimised
Start-Sleep -Milliseconds 500
$r = New-Object Win+RECT
[Win]::GetWindowRect($p.MainWindowHandle, [ref]$r) | Out-Null
$w = $r.R - $r.L; $h = $r.B - $r.T
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$dc = $g.GetHdc()
[Win]::PrintWindow($p.MainWindowHandle, $dc, 2) | Out-Null   # PW_RENDERFULLCONTENT
$g.ReleaseHdc($dc)
if ($Crop) {
  $c = $Crop.Split(",") | ForEach-Object { [int]$_ }
  $rect = New-Object System.Drawing.Rectangle $c[0], $c[1], $c[2], $c[3]
  $bmp = $bmp.Clone($rect, $bmp.PixelFormat)
}
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
"saved ${w}x${h} -> $Out"

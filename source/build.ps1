$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /optimize+ /platform:x64 /target:winexe "/win32manifest:$PSScriptRoot\ebb.manifest" "/win32icon:$PSScriptRoot\ebb.ico" /reference:System.Windows.Forms.dll "/out:$root\ebb.exe" "$PSScriptRoot\ebb.cs"
if ($LASTEXITCODE -ne 0) {throw 'Launcher build failed.'}

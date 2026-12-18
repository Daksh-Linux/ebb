param([Parameter(Mandatory)][string]$Out,[Parameter(Mandatory)][string]$Sdk,
[Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint,
[Parameter(Mandatory)][uri]$Timestamp)
$ErrorActionPreference='Stop'
if($Timestamp.Scheme -ne 'https'){throw 'Supply an HTTPS RFC 3161 timestamp service'}
$cert=Get-Item "Cert:\CurrentUser\My\$Thumbprint"
if(!$cert.HasPrivateKey -or !$cert.Verify()){throw 'A trusted signing identity with a private key is required'}
$pending=Join-Path $Out 'ebb.appinstaller.pending'
$xml=[xml](Get-Content $pending -Raw)
$pkg=$xml.AppInstaller.MainPackage
if($pkg.Name -like 'DakshHQ.EbbPreview.*' -or $pkg.Publisher -cne $cert.Subject){throw 'Test package or publisher mismatch'}
$file=Join-Path $Out "$($pkg.Name)-$($pkg.Version)-x64.msix"
if(([uri]$pkg.Uri).Scheme -ne 'https' -or ([uri]$pkg.Uri).Segments[-1] -ne (Split-Path $file -Leaf)){throw 'Invalid download URL'}
& python "$PSScriptRoot/update_check.py" $pending $file
if($LASTEXITCODE){throw 'Invalid production update feed'}
& "$Sdk/signtool.exe" sign /sha1 $Thumbprint /fd SHA256 /tr $Timestamp.AbsoluteUri /td SHA256 $file
if($LASTEXITCODE){throw 'Signing failed'}
& "$Sdk/signtool.exe" verify /pa /all /v $file
if($LASTEXITCODE){throw 'Signature verification failed'}
Copy-Item $pending (Join-Path $Out 'ebb.appinstaller')
Get-FileHash $file,(Join-Path $Out 'ebb.appinstaller') -Algorithm SHA256

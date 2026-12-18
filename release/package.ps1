param(
 [Parameter(Mandatory)][ValidateSet('Store','Direct')][string]$Channel,
 [Parameter(Mandatory)][string]$Sdk,
 [Parameter(Mandatory)][string]$Out,
 [ValidatePattern('^[a-zA-Z0-9.-]{3,50}$')][string]$Name,
 [string]$Publisher,[string]$DisplayPublisher,[uri]$UpdateRoot,
 [switch]$Rehearsal,[string]$Build
)
$ErrorActionPreference='Stop'
$Source=Split-Path -Parent $PSScriptRoot
if(!$Build){$Build=$Source}
$Build=(Resolve-Path $Build).Path
$Sdk=(Resolve-Path $Sdk).Path
$Version='1.0.0.0'
if($Rehearsal){
  $Name="DakshHQ.EbbPreview.$Channel"
  $Publisher='CN=Ebb Package Test'
  $DisplayPublisher='ebb package test'
  $UpdateRoot=[uri]'https://example.invalid/ebb/'
} elseif(!$Name -or !$Publisher.StartsWith('CN=') -or !$DisplayPublisher){
  throw 'Supply the publisher identity and display name.'
}
if(!$Rehearsal -and ($Name -like 'DakshHQ.EbbPreview.*' -or $Publisher -eq 'CN=Ebb Package Test')){throw 'Preview identity in production'}
if($Channel -eq 'Direct' -and (!$UpdateRoot -or $UpdateRoot.Scheme -ne 'https' -or $UpdateRoot.UserInfo -or (!$Rehearsal -and ($UpdateRoot.IsLoopback -or $UpdateRoot.Host -like '*.invalid')) -or $UpdateRoot.Query -or $UpdateRoot.Fragment -or !$UpdateRoot.AbsolutePath.EndsWith('/'))){throw 'Use an HTTPS update directory ending in /'}
$metadata=Get-Content "$Build/engine/ebb-native.txt"
& {
  $hash=(Get-FileHash "$Source/source/ebb.patch").Hash
  if($metadata[0] -ne 'ebb 1.0.0 for Windows x64' -or $metadata[1] -ne 'Chromium 160.0.8195.45' -or $metadata[2] -ne 'Base c939902b6dafdbe4085a31c5703569f2efd56588' -or $metadata[3] -ne "Patch SHA-256 $hash"){throw 'Source and runtime mismatch'}
  if([Diagnostics.FileVersionInfo]::GetVersionInfo("$Build/engine/chrome.exe").FileVersion -notlike '160.0.8195.45*'){throw 'Unexpected Chromium binary'}
}
$locked=@{}
foreach($line in Get-Content "$PSScriptRoot/engine.sha256"){
  if($line -notmatch '^([a-f0-9]{64})  (engine/[a-z0-9_./-]+)$' -or $Matches[2].Contains('..')){throw 'Bad runtime file list'}
  $key=$Matches[2]
  if($locked.ContainsKey($key)){throw 'Duplicate runtime entry'}
  $locked[$key]=$Matches[1]
}
if($locked.Count -ne 263){throw 'Incomplete RC1 runtime manifest'}
if((Get-Item "$Source/ebb.exe").VersionInfo.FileVersion -ne $Version){throw 'Wrong launcher version'}
$Out=[IO.Path]::GetFullPath($Out)
New-Item -Type Directory -Force $Out|Out-Null
$Stage=New-Item -Type Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("stage-$Channel-"+[guid]::NewGuid()))
$map=[Collections.Generic.List[string]]::new()
$map.Add('[Files]')
function Add-EbbMapping([string]$path,[string]$relative){
  $item=Get-Item -LiteralPath $path -ErrorAction Stop
  if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Refusing a linked file'}
  $map.Add(('"{0}" "{1}"' -f $item.FullName,$relative))
}
Get-ChildItem -LiteralPath "$Build/engine" -Recurse -File|ForEach-Object {
  $relative=$_.FullName.Substring($Build.Length+1)
  $key=$relative.Replace('\','/')
  if(!$locked.ContainsKey($key) -or (Get-FileHash -LiteralPath $_.FullName).Hash -ne $locked[$key]){throw "Unexpected runtime file or contents $key"}
  $locked.Remove($key)
  Add-EbbMapping $_.FullName $relative
}
if($locked.Count){throw 'Incomplete runtime'}
foreach($file in 'MEDIA.md','FFMPEG-NOTICES.txt','LGPL-2.1.txt','ebb.exe','LICENSE','NOTICE','CHROMIUM-LICENSE','PRIVACY.md','SECURITY.md','source/FILTERS.md'){
  Add-EbbMapping "$Source/$file" (Split-Path -Leaf $file)
}
foreach($media in 'ebb16.png','ebb32.png','ebb44.png','ebb48.png','ebb50.png','ebb128.png','ebb150.png','Dawn.png','Dusk.png','low-tide.mp3','after-hours.mp3','glass-harbor.mp3'){
  Add-EbbMapping "$Source/app/$media" "app\$media" 
}
$P=[Security.SecurityElement]::Escape($Publisher)
$D=[Security.SecurityElement]::Escape($DisplayPublisher)
$Label=if($Rehearsal){"ebb 1.0 RC1 ($Channel)"}else{'ebb'}
@"
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
 IgnorableNamespaces="uap rescap">
 <Identity Name="$Name" Publisher="$P" Version="$Version" ProcessorArchitecture="x64"/>
 <Properties><DisplayName>$Label</DisplayName><PublisherDisplayName>$D</PublisherDisplayName><Logo>app\ebb50.png</Logo></Properties>
 <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
 <Resources><Resource Language="en-US"/></Resources>
 <Applications><Application Id="Ebb" Executable="ebb.exe" EntryPoint="Windows.FullTrustApplication">
 <uap:VisualElements DisplayName="$Label" Description="Browse the web with edge-to-edge tabs and music" Square150x150Logo="app\ebb150.png" Square44x44Logo="app\ebb44.png" BackgroundColor="transparent"/>
 <Extensions>
 <uap:Extension Category="windows.protocol"><uap:Protocol Name="https"><uap:DisplayName>$Label</uap:DisplayName></uap:Protocol></uap:Extension>
 <uap:Extension Category="windows.protocol"><uap:Protocol Name="http"><uap:DisplayName>$Label</uap:DisplayName></uap:Protocol></uap:Extension>
 </Extensions>
 </Application></Applications>
 <Capabilities><rescap:Capability Name="runFullTrust"/></Capabilities>
</Package>
"@ | Set-Content "$Stage/AppxManifest.xml" -Encoding UTF8
Add-EbbMapping "$Stage/AppxManifest.xml" 'AppxManifest.xml'
$map | Set-Content "$Stage/map.txt" -Encoding UTF8
$File="$Name-$Version-x64.msix"
& "$Sdk/MakeAppx.exe" pack /o /f "$Stage/map.txt" /p "$Out/$File" 2>&1 | Select-Object -Last 8
if($LASTEXITCODE){throw 'MakeAppx failed'}
if($Channel -eq 'Direct'){
  $Url=[Security.SecurityElement]::Escape($UpdateRoot.AbsoluteUri)
@"
<AppInstaller xmlns="http://schemas.microsoft.com/appx/appinstaller/2018" Uri="$($Url)ebb.appinstaller" Version="$Version">
 <MainPackage Name="$Name" Publisher="$P" ProcessorArchitecture="x64" Version="$Version" Uri="$Url$File"/>
 <UpdateSettings>
  <OnLaunch HoursBetweenUpdateChecks="4" ShowPrompt="true" UpdateBlocksActivation="false"/>
  <AutomaticBackgroundTask/>
 </UpdateSettings>
</AppInstaller>
"@ | Set-Content "$Out/ebb.appinstaller.pending" -Encoding UTF8
}
Write-Output "Unsigned $Channel package $Out/$File"




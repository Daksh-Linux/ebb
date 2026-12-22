param([Parameter(Mandatory)][string]$Build)
$ErrorActionPreference='Stop'
$Build=(Resolve-Path $Build).Path
$prepare=Start-Process -FilePath "$Build/ebb.exe" -ArgumentList "--prepare-engine-only" -WindowStyle Hidden -Wait -PassThru
if($prepare.ExitCode -ne 0){throw "Engine setup failed"}
$scratch=New-Item -Type Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ('ebb-tests-'+[guid]::NewGuid()))
Push-Location $scratch
try {
  foreach($test in 'newtab','hometabs','prefs','prefsRestart','privacy','typing','media','suggest'){
    & node "$PSScriptRoot/run.cjs" $Build $test
    if($LASTEXITCODE){throw "Failed $test. Test files in $scratch"}
  }
} finally { Pop-Location }


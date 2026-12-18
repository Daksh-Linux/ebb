param([Parameter(Mandatory=$true)][string]$ChromiumSrc)
$ErrorActionPreference='Stop'
$target=Join-Path $ChromiumSrc 'chrome/browser/ui/views/frame/ebb_pages.inc'
$app=Join-Path (Split-Path -Parent $PSScriptRoot) 'app'
$builder=[Text.StringBuilder]::new()
[void]$builder.AppendLine('// Generated from the trusted ebb UI sources by pages.ps1.')
function Add-EbbResource([string]$name,[string]$data) {
    $data=$data.Replace("`r`n","`n").TrimEnd()
    $data=[regex]::Replace($data,'(?m)[ \t]+$','')
    if ($data.Contains(')EBBDOC"') -or $name -notmatch '^[a-z]+\.(html|css|js)$') {throw $name}
    [void]$builder.AppendLine(('  if (path == "'+$name+'") return R"EBBDOC('+$data+')EBBDOC";'))
}
# Preserve source order and the self-only CSP, with two resource loads per page.
foreach ($item in (Get-ChildItem -LiteralPath $app -File -Filter '*.html' | Sort-Object Name)) {
    $html=[IO.File]::ReadAllText($item.FullName)
    foreach ($type in @('js','css')) {
        if ($type -eq 'js') {
            $pattern='<script defer src="([a-z]+\.js)"></script>'
            $separator="`n;`n"
        } else {
            $pattern='<link rel="stylesheet" href="([a-z]+\.css)">'
            $separator="`n"
        }
        $tags=[regex]::Matches($html,$pattern)
        if (!$tags.Count) {throw "No $type resources in $item"}
        $parts=foreach ($tag in $tags) {
            [IO.File]::ReadAllText((Join-Path $app $tag.Groups[1].Value)).TrimEnd()
        }
        $bundle=$item.BaseName+'bundle.'+$type
        Add-EbbResource $bundle ($parts -join $separator)
        for ($i=$tags.Count-1;$i -ge 0;$i--) {
            $tag=$tags[$i]
            $html=$html.Remove($tag.Index,$tag.Length)
            if ($i -eq 0) {$html=$html.Insert($tag.Index,$tag.Value.Replace($tag.Groups[1].Value,$bundle))}
        }
    }
    Add-EbbResource $item.Name $html
}
[IO.File]::WriteAllText($target,$builder.ToString().Replace("`r`n","`n"),[Text.UTF8Encoding]::new($false))

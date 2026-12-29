$ErrorActionPreference = 'Stop'
$scriptPath = (Resolve-Path (Join-Path $PSScriptRoot '..\apply-ruleset.ps1')).Path
$testDir = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
$stubPath = Join-Path $testDir 'gh.cmd'
$originalPath = $env:PATH
$windowsPowerShell = (Get-Command powershell.exe).Source

New-Item -ItemType Directory -Path $testDir | Out-Null
try {
    Set-Content -LiteralPath $stubPath -Encoding Ascii -Value @'
@echo off
if "%*"=="api repos/example/ruleset-test/rulesets" (
    echo []
    exit /b 0
)
if "%1 %2 %3 %4 %5"=="api --method POST repos/example/ruleset-test/rulesets --input" exit /b 0
exit /b 1
'@
    $env:PATH = "$testDir;$originalPath"
    Push-Location -LiteralPath $testDir
    try {
        $output = 'example/ruleset-test' | & $windowsPowerShell -NoProfile -ExecutionPolicy Bypass -File $scriptPath
        if ($LASTEXITCODE -ne 0 -or $output -notcontains "Created ruleset 'protect-main' on example/ruleset-test.") {
            throw "Applying the default ruleset with a prompted Repo failed: $output"
        }
    } finally {
        Pop-Location
    }
} finally {
    $env:PATH = $originalPath
    if (Test-Path -LiteralPath $stubPath) { Remove-Item -LiteralPath $stubPath }
    Remove-Item -LiteralPath $testDir
}

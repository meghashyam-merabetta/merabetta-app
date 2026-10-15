param([switch]$Web, [switch]$Clear)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    $portableNode = Join-Path $PSScriptRoot '.tools/node-v22.16.0-win-x64'
    if (-not (Test-Path -LiteralPath (Join-Path $portableNode 'node.exe'))) { throw 'Install Node.js 22 LTS first.' }
    $env:Path = $portableNode + ';' + $env:Path
}
if (-not (Test-Path -LiteralPath 'node_modules')) {
    npm.cmd install
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
}
$expoArguments = @('expo', 'start')
if ($Web) { $expoArguments += '--web' } else { $expoArguments += @('--go', '--lan') }
if ($Clear) { $expoArguments += '--clear' }
npx.cmd @expoArguments

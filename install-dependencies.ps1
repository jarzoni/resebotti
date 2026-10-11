$ErrorActionPreference = 'Stop'

$runtimeDirectory = Join-Path $PSScriptRoot 'tools\node-v24.14.0-win-x64'
$npm = Join-Path $runtimeDirectory 'npm.cmd'
if (-not (Test-Path -LiteralPath $npm)) {
  throw "Resebotti's local npm is missing: $npm"
}

# Keep npm's package cache with the project too; no cache is written to a user-profile drive.
$env:npm_config_cache = Join-Path $PSScriptRoot 'data\npm-cache'
& $npm install
exit $LASTEXITCODE

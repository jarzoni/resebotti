$ErrorActionPreference = 'Stop'

$runtime = Join-Path $PSScriptRoot 'tools\node-v24.14.0-win-x64\node.exe'
if (-not (Test-Path -LiteralPath $runtime)) {
  throw "Resebotti's local Node runtime is missing: $runtime"
}

& $runtime (Join-Path $PSScriptRoot 'src\index.js')
exit $LASTEXITCODE

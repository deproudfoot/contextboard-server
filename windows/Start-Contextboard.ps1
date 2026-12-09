$ErrorActionPreference = "Stop"

function Test-Windows10OrNewer {
  try {
    $os = Get-CimInstance -ClassName Win32_OperatingSystem
    $versionText = "$($os.Version)"
  } catch {
    $versionText = "$([Environment]::OSVersion.Version)"
  }
  $parts = $versionText.Split(".")
  $major = [int]$parts[0]
  $build = 0
  if ($parts.Length -ge 3) { $build = [int]$parts[2] }
  if ($major -gt 10) { return $true }
  if ($major -eq 10 -and $build -ge 10240) { return $true }
  return $false
}

if (-not (Test-Windows10OrNewer)) {
  Write-Host "Contextboard needs Windows 10 or newer."
  exit 1
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Host "Node.js 20 or newer is required."
  Write-Host "Download it from https://nodejs.org/ and then run this again."
  Start-Process "https://nodejs.org/en/download"
  exit 1
}

$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
& node ".\scripts\start-local.mjs"
exit $LASTEXITCODE

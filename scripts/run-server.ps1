param(
  [int]$Port = 3000,
  [int]$CheckIntervalSeconds = 60,
  [string]$Branch = ""
)

# Kosmobrawl Auto-Updating Home Server Runner
# Run this on your dedicated Server PC.
# Whenever you push changes to GitHub from IntelliJ, this script detects the
# new commit, runs git pull + npm install (if needed), and restarts the server.

$ErrorActionPreference = "Continue"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

if (-not $Branch) {
  $detected = (& git rev-parse --abbrev-ref HEAD 2>$null)
  if ($detected) { $Branch = $detected.Trim() } else { $Branch = "master" }
}

$env:PORT = "$Port"
$nodeCmd = "node"
$npmCmd = "npm.cmd"

# Optional local DuckDNS config (gitignored: duckdns.local.json)
# Format: { "domain": "kosmobrawl", "token": "YOUR-DUCKDNS-TOKEN" }
$duckCfgPath = Join-Path $repoRoot "duckdns.local.json"
$duckCfg = $null
if (Test-Path $duckCfgPath) {
  try {
    $duckCfg = Get-Content $duckCfgPath -Raw | ConvertFrom-Json
  } catch {
    Write-Host "[DUCKDNS] Could not parse duckdns.local.json" -ForegroundColor Red
  }
}

function Update-DuckDns {
  if (-not $duckCfg -or -not $duckCfg.domain -or -not $duckCfg.token) { return }
  try {
    $uri = "https://www.duckdns.org/update?domains=$($duckCfg.domain)&token=$($duckCfg.token)&ip="
    $resp = (Invoke-WebRequest -Uri $uri -UseBasicParsing -TimeoutSec 10).Content.Trim()
    if ($resp -eq "OK") {
      Write-Host "[$(Get-Date -Format 'HH:mm:ss')] DuckDNS updated ($($duckCfg.domain).duckdns.org -> OK)" -ForegroundColor DarkGreen
    } else {
      Write-Host "[$(Get-Date -Format 'HH:mm:ss')] DuckDNS warning: $resp" -ForegroundColor Yellow
    }
  } catch {
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] DuckDNS update failed (will retry)." -ForegroundColor Yellow
  }
}

function Start-KosmoServer {
  Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Starting Kosmobrawl server on port $Port..." -ForegroundColor Cyan
  return Start-Process -FilePath $nodeCmd -ArgumentList "server/index.js" -WorkingDirectory $repoRoot -PassThru -NoNewWindow
}

Write-Host "==========================================" -ForegroundColor DarkCyan
Write-Host "  KOSMOBRAWL AUTO-UPDATING SERVER HOST" -ForegroundColor Cyan
Write-Host "  Port: $Port | Auto-check: every ${CheckIntervalSeconds}s" -ForegroundColor Gray
if ($duckCfg -and $duckCfg.domain) {
  Write-Host "  DuckDNS: $($duckCfg.domain).duckdns.org (auto-IP active)" -ForegroundColor Green
}
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "==========================================" -ForegroundColor DarkCyan

if (-not (Test-Path (Join-Path $repoRoot "node_modules"))) {
  Write-Host "[SETUP] Installing npm packages..." -ForegroundColor Yellow
  & $npmCmd install
}

Update-DuckDns
$lastDuckUpdate = Get-Date
$serverProc = Start-KosmoServer

try {
  while ($true) {
    Start-Sleep -Seconds $CheckIntervalSeconds

    # Refresh DuckDNS IP every 5 minutes (handles dynamic ISP IPs & moving houses)
    if ($duckCfg -and ((Get-Date) - $lastDuckUpdate).TotalMinutes -ge 5) {
      Update-DuckDns
      $lastDuckUpdate = Get-Date
    }

    # Auto-restart if server crashed unexpectedly
    if ($serverProc.HasExited) {
      Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Server exited (code $($serverProc.ExitCode)). Restarting..." -ForegroundColor Red
      $serverProc = Start-KosmoServer
      continue
    }

    # Check GitHub for new commits
    $gitExe = Get-Command git -ErrorAction SilentlyContinue
    if (-not $gitExe) { continue }

    & git fetch origin $Branch --quiet 2>$null
    if ($LASTEXITCODE -ne 0) { continue }

    $localHash = (& git rev-parse HEAD 2>$null).Trim()
    $remoteHash = (& git rev-parse "origin/$Branch" 2>$null).Trim()

    if ($localHash -and $remoteHash -and ($localHash -ne $remoteHash)) {
      Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Update detected ($($localHash.Substring(0,7)) -> $($remoteHash.Substring(0,7)))!" -ForegroundColor Green

      $pkgChanged = (& git diff --name-only $localHash $remoteHash -- package.json package-lock.json 2>$null)

      Write-Host "[UPDATE] Stopping server..." -ForegroundColor Yellow
      if (-not $serverProc.HasExited) {
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 500
      }

      Write-Host "[UPDATE] Pulling latest code from GitHub..." -ForegroundColor Yellow
      & git pull origin $Branch

      if ($pkgChanged) {
        Write-Host "[UPDATE] package.json changed — running npm install..." -ForegroundColor Yellow
        & $npmCmd install
      }

      $serverProc = Start-KosmoServer
      Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Server updated and back online!" -ForegroundColor Green
    }
  }
} finally {
  if ($serverProc -and -not $serverProc.HasExited) {
    Write-Host "`nStopping Kosmobrawl server..." -ForegroundColor Yellow
    Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
  }
}

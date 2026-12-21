<#
.SYNOPSIS
    Loads environment variables from .env, seeds the local test admin account, and starts the Spring Boot server.

.EXAMPLE
    .\run.ps1
    .\run.ps1 -EnvFile ..\.env
    .\run.ps1 -SkipSeed
#>
[CmdletBinding()]
param(
    [string]$EnvFile = "",
    [switch]$SkipSeed,
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$MavenArgs = @()
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$mvnw = Join-Path $scriptDir 'mvnw.cmd'

if (-not (Test-Path -LiteralPath $mvnw)) {
    Write-Error "Maven wrapper not found at $mvnw"
    exit 1
}

# Resolve .env file: explicit -EnvFile -> $env:ENV_FILE -> server\.env -> repo root .env
if ([string]::IsNullOrWhiteSpace($EnvFile)) {
    if (-not [string]::IsNullOrWhiteSpace($env:ENV_FILE)) {
        $EnvFile = $env:ENV_FILE
    } elseif (Test-Path -LiteralPath (Join-Path $scriptDir '.env')) {
        $EnvFile = Join-Path $scriptDir '.env'
    } elseif (Test-Path -LiteralPath (Join-Path $repoRoot '.env')) {
        $EnvFile = Join-Path $repoRoot '.env'
    } else {
        $EnvFile = Join-Path $scriptDir '.env'
    }
}

if (-not (Test-Path -LiteralPath $EnvFile)) {
    Write-Error "Environment file not found at '$EnvFile'. Copy '.env.example' to 'server\.env' (or repo root '.env') and fill in your values."
    exit 1
}

$resolvedEnvFile = (Resolve-Path -LiteralPath $EnvFile).Path
Write-Host "Loading environment variables from $resolvedEnvFile ..." -ForegroundColor Cyan
$loadedCount = 0
foreach ($rawLine in [System.IO.File]::ReadAllLines($resolvedEnvFile)) {
    $line = $rawLine.Trim()
    if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith('#')) {
        continue
    }
    if ($line.StartsWith('export ')) {
        $line = $line.Substring(7).Trim()
    }

    $eqIndex = $line.IndexOf('=')
    if ($eqIndex -lt 1) {
        continue
    }

    $key = $line.Substring(0, $eqIndex).Trim()
    $value = $line.Substring($eqIndex + 1).Trim()

    if ($value.Length -ge 2) {
        $firstChar = $value[0]
        $lastChar = $value[$value.Length - 1]
        if (($firstChar -eq '"' -and $lastChar -eq '"') -or ($firstChar -eq "'" -and $lastChar -eq "'")) {
            $value = $value.Substring(1, $value.Length - 2)
        }
    }

    [System.Environment]::SetEnvironmentVariable($key, $value, 'Process')
    $loadedCount++
}
Write-Host "Loaded $loadedCount environment variable(s)." -ForegroundColor Green

if (-not (Get-Command java -ErrorAction SilentlyContinue) -and [string]::IsNullOrWhiteSpace($env:JAVA_HOME)) {
    Write-Error "Java was not found in PATH and JAVA_HOME is not set. Please install JDK 21 and set JAVA_HOME."
    exit 1
}

Push-Location $scriptDir
try {
    if (-not $SkipSeed) {
        Write-Host ""
        Write-Host "Running AdminTestDataSeederTest ..." -ForegroundColor Cyan
        & $mvnw "-Dtest=AdminTestDataSeederTest" "-Dseed.admin=true" test
        if ($LASTEXITCODE -ne 0) {
            Write-Error "AdminTestDataSeederTest failed with exit code $LASTEXITCODE. Ensure PostgreSQL and Redis are running and your .env values are valid."
            exit $LASTEXITCODE
        }
        Write-Host "Test admin seeded successfully (phone: 01099990000)." -ForegroundColor Green
    }

    Write-Host ""
    Write-Host "Starting Spring Boot server ..." -ForegroundColor Cyan
    & $mvnw spring-boot:run "-Dmaven.test.skip=true" @MavenArgs
    exit $LASTEXITCODE
} finally {
    Pop-Location
}

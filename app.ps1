param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('start', 'stop')]
    [string]$Action
)

$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$runtimeDirectory = Join-Path $projectRoot '.runtime'
. (Join-Path $projectRoot 'scripts/processos.ps1')

function Test-PortInUse([int]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Wait-ForService([string]$Url, [string]$ServiceName, [string]$StateFile, [int]$TimeoutSeconds = 120) {
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (-not (Get-ManagedProcess $StateFile)) {
            throw "$ServiceName encerrou durante a inicialização. Consulte os logs em $runtimeDirectory."
        }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 3
            if ($response.StatusCode -eq 200) {
                Write-Host "$ServiceName disponível em $Url." -ForegroundColor Green
                return
            }
        } catch { } # Serviço ainda indisponível; o tipo da exceção muda entre PowerShell 5.1 e 7.
        Start-Sleep -Seconds 1
    }
    throw "$ServiceName não respondeu em $TimeoutSeconds segundos. Consulte os logs em $runtimeDirectory."
}

function Start-ManagedService([string]$ServiceName, [int]$Port, [string]$Directory, [string]$Command) {
    $stateFile = Join-Path $runtimeDirectory "$ServiceName.process.json"
    if (Get-ManagedProcess $stateFile) { return $stateFile }
    if (Test-PortInUse $Port) {
        throw "A porta $Port está ocupada por um processo não gerenciado. Ele foi preservado."
    }
    $escapedDirectory = $Directory.Replace("'", "''")
    $code = "Set-Location -LiteralPath '$escapedDirectory'; $Command; exit `$LASTEXITCODE"
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($code))
    $process = Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile', '-EncodedCommand', $encoded `
        -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $runtimeDirectory "$ServiceName.out.log") `
        -RedirectStandardError (Join-Path $runtimeDirectory "$ServiceName.err.log")
    Save-ManagedProcess $process $stateFile
    return $stateFile
}

Push-Location -LiteralPath $projectRoot
try {
    if ($Action -eq 'start') {
        New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
        foreach ($command in @('docker', 'java', 'npm.cmd')) {
            if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "$command não foi encontrado no PATH." }
        }
        if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'frontend/node_modules/.bin/ng.cmd'))) {
            throw 'Instale as dependências com npm ci na pasta frontend antes de iniciar.'
        }
        # Verifica conflitos antes de iniciar qualquer serviço.
        foreach ($service in @(@{ Name = 'backend'; Port = 8080 }, @{ Name = 'frontend'; Port = 4200 })) {
            if ((Test-PortInUse $service.Port) -and -not (Get-ManagedProcess (Join-Path $runtimeDirectory "$($service.Name).process.json"))) {
                throw "A porta $($service.Port) está ocupada por um processo não gerenciado. Ele foi preservado."
            }
        }
        & docker compose up -d --wait postgres postgres-test
        if ($LASTEXITCODE -ne 0) { throw 'Não foi possível iniciar os bancos de dados.' }
        $backendState = Start-ManagedService 'backend' 8080 (Join-Path $projectRoot 'backend') '.\mvnw.cmd spring-boot:run'
        Wait-ForService 'http://localhost:8080/api/v1/health' 'Backend' $backendState
        $frontendState = Start-ManagedService 'frontend' 4200 (Join-Path $projectRoot 'frontend') 'npm.cmd start'
        Wait-ForService 'http://localhost:4200' 'Frontend' $frontendState
        Write-Host 'Aplicação iniciada: http://localhost:4200' -ForegroundColor Green
    } else {
        Stop-ManagedProcess (Join-Path $runtimeDirectory 'frontend.process.json') 'Frontend'
        Stop-ManagedProcess (Join-Path $runtimeDirectory 'backend.process.json') 'Backend'
        & docker compose stop postgres postgres-test
        if ($LASTEXITCODE -ne 0) { throw 'Não foi possível parar os containers do projeto.' }
        Write-Host 'Serviços gerenciados encerrados; dados e processos externos preservados.' -ForegroundColor Green
    }
} finally {
    Pop-Location
}

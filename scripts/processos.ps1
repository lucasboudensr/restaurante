# Gerencia apenas os processos iniciados por este projeto.
function Get-ManagedProcess([string]$StateFile) {
    if (-not (Test-Path -LiteralPath $StateFile)) { return $null }
    $state = Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
    $process = Get-Process -Id $state.Id -ErrorAction SilentlyContinue
    if ($process -and $process.StartTime.ToUniversalTime().Ticks.ToString() -eq $state.StartTicks) {
        return $process
    }
    return $null
}

function Save-ManagedProcess($Process, [string]$StateFile) {
    @{ Id = $Process.Id; StartTicks = $Process.StartTime.ToUniversalTime().Ticks.ToString() } |
        ConvertTo-Json | Set-Content -LiteralPath $StateFile -Encoding UTF8
}

function Stop-ManagedProcess([string]$StateFile, [string]$ServiceName) {
    $rootProcess = Get-ManagedProcess $StateFile
    if (-not $rootProcess) {
        Write-Host "$ServiceName não possui processo gerenciado ativo. Outros processos foram preservados."
        return
    }
    # Captura descendentes antes de encerrar o pai. A data protege contra reutilização de PID.
    $snapshot = @(Get-CimInstance Win32_Process)
    $owned = [System.Collections.Generic.List[object]]::new()
    $owned.Add(@{ Id = $rootProcess.Id; StartTicks = $rootProcess.StartTime.ToUniversalTime().Ticks.ToString() })
    for ($index = 0; $index -lt $owned.Count; $index++) {
        $parent = $owned[$index]
        foreach ($child in $snapshot) {
            if ($child.ParentProcessId -eq $parent.Id -and $child.CreationDate -and
                $child.CreationDate.ToUniversalTime().Ticks -ge [long]$parent.StartTicks) {
                $owned.Add(@{ Id = [int]$child.ProcessId; StartTicks = $child.CreationDate.ToUniversalTime().Ticks.ToString() })
            }
        }
    }
    for ($index = $owned.Count - 1; $index -ge 0; $index--) {
        $entry = $owned[$index]
        $process = Get-Process -Id $entry.Id -ErrorAction SilentlyContinue
        if ($process -and [Math]::Abs($process.StartTime.ToUniversalTime().Ticks - [long]$entry.StartTicks) -lt 10) {
            Stop-Process -Id $process.Id -Force
        }
    }
    Write-Host "$ServiceName encerrado." -ForegroundColor Yellow
}

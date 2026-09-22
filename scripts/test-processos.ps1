$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'processos.ps1')
$script:stopped = @()
$instant = [datetime]'2026-09-01T12:00:00Z'
$script:processes = @{
    100 = [pscustomobject]@{ Id = 100; StartTime = $instant }
    101 = [pscustomobject]@{ Id = 101; StartTime = $instant.AddSeconds(1) }
    102 = [pscustomobject]@{ Id = 102; StartTime = $instant.AddSeconds(2) }
    200 = [pscustomobject]@{ Id = 200; StartTime = $instant }
}
function Test-Path { param($LiteralPath) return $true }
function Get-Content { param($LiteralPath, [switch]$Raw) return (@{ Id = 100; StartTicks = $instant.ToUniversalTime().Ticks.ToString() } | ConvertTo-Json) }
function Get-Process { param($Id, $ErrorAction) return $script:processes[[int]$Id] }
function Stop-Process { param($Id, [switch]$Force) $script:stopped += [int]$Id }
function Get-CimInstance { param($ClassName) return @(
    [pscustomobject]@{ ProcessId = 101; ParentProcessId = 100; CreationDate = $instant.AddSeconds(1) },
    [pscustomobject]@{ ProcessId = 102; ParentProcessId = 101; CreationDate = $instant.AddSeconds(2) },
    [pscustomobject]@{ ProcessId = 200; ParentProcessId = 1; CreationDate = $instant }
) }
Stop-ManagedProcess 'teste.json' 'Teste'
if (($script:stopped -join ',') -ne '102,101,100') { throw 'Falha: ordem ou limite da árvore de processos incorretos.' }
$script:stopped = @()
$script:processes[100].StartTime = $instant.AddMinutes(1)
Stop-ManagedProcess 'teste.json' 'PID reutilizado'
if ($script:stopped.Count -ne 0) { throw 'Falha: processo com PID reutilizado foi encerrado.' }
Write-Host '2 testes de gerenciamento de processos aprovados.'

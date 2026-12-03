[CmdletBinding()]
param(
    [Parameter(Mandatory)][int]$WorkerProcessId,
    [Parameter(Mandatory)][string]$Destination,
    [Parameter(Mandatory)][string]$Props
)

$ErrorActionPreference = 'Stop'
$owner = Get-Process -Id $WorkerProcessId
$mutex = [Threading.Mutex]::new($false, 'Global\WingsGoE13Render')
$locked = $false
$renderer = $null
try {
    try {
        while (!$owner.HasExited -and !($locked = $mutex.WaitOne(1000))) {}
    }
    catch [Threading.AbandonedMutexException] {
        $locked = $true
    }
    if ($owner.HasExited) { throw 'Worker stopped before rendering.' }
    $info = [Diagnostics.ProcessStartInfo]::new()
    $info.FileName = (Get-Command bun -CommandType Application | Select-Object -First 1).Source
    $info.WorkingDirectory = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../reference-v5')).Path
    $info.UseShellExecute = $false
    foreach ($argument in @('run','remotion','render','dynamic-entry.tsx','WingsGoTour',$Destination,"--props=$Props")) {
        $info.ArgumentList.Add($argument)
    }
    $renderer = [Diagnostics.Process]::Start($info)
    while (!$renderer.WaitForExit(500)) {
        if ($owner.HasExited) { throw 'Worker exited during render.' }
    }
    exit $renderer.ExitCode
}
finally {
    if ($renderer -and !$renderer.HasExited) {
        $renderer.Kill($true)
        $renderer.WaitForExit()
    }
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
    $owner.Dispose()
}

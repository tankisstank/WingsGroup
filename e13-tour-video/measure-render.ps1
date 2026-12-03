# Run on the Windows worker with Remotion and FFmpeg installed.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$CompositionDirectory,
    [Parameter(Mandatory)][string]$Entry,
    [Parameter(Mandatory)][string]$CompositionId,
    [Parameter(Mandatory)][string]$PropsFile,
    [Parameter(Mandatory)][string]$OutputFile
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $CompositionDirectory).Path
$props = (Resolve-Path -LiteralPath $PropsFile).Path
$destination = [IO.Path]::GetFullPath($OutputFile)
if ([IO.File]::Exists($destination)) {
    throw "Choose a new MP4 path. A file already exists at $destination"
}
$bun = (Get-Command bun -CommandType Application | Select-Object -First 1).Source
$decoder = (Get-Command ffmpeg -CommandType Application | Select-Object -First 1).Source
$probe = (Get-Command ffprobe -CommandType Application | Select-Object -First 1).Source
$info = [Diagnostics.ProcessStartInfo]::new()
$info.FileName = $bun
$info.WorkingDirectory = $root
$info.UseShellExecute = $false
foreach ($argument in @('run', 'remotion', 'render', $Entry, $CompositionId, $destination, "--props=$props")) {
    $info.ArgumentList.Add($argument)
}
$watch = [Diagnostics.Stopwatch]::StartNew()
$process = [Diagnostics.Process]::Start($info)
[long]$peakBytes = 0
[int]$samples = 0
while (!$process.HasExited) {
    $processes = @(Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,WorkingSetSize)
    $children = $processes | Group-Object -Property ParentProcessId -AsHashTable -AsString
    $pending = [Collections.Generic.Queue[uint32]]::new()
    $pending.Enqueue($process.Id)
    $seen = [Collections.Generic.HashSet[uint32]]::new()
    [long]$workingBytes = 0
    while ($pending.Count) {
        $identifier = $pending.Dequeue()
        if (!$seen.Add($identifier)) { continue }
        foreach ($child in $children[[string]$identifier]) {
            $workingBytes += $child.WorkingSetSize
            $pending.Enqueue($child.ProcessId)
        }
    }
    $rootRecord = $processes | Where-Object ProcessId -eq $process.Id | Select-Object -First 1
    $workingBytes += $rootRecord.WorkingSetSize
    $peakBytes = [Math]::Max($peakBytes, $workingBytes)
    $samples++
    [void]$process.WaitForExit(1000)
}
$watch.Stop()
if ($process.ExitCode -ne 0) { throw "Remotion exited $($process.ExitCode)" }
& $decoder -nostdin -v error -xerror -i $destination -f null NUL
if ($LASTEXITCODE -ne 0) { throw 'The rendered video failed full decode.' }
$metadata = & $probe -v error -select_streams v:0 -show_entries 'stream=codec_name,width,height,nb_frames:format=duration' -of json $destination
if ($LASTEXITCODE -ne 0) { throw 'ffprobe failed.' }
[pscustomobject]@{
    output = $destination
    renderSeconds = [Math]::Round($watch.Elapsed.TotalSeconds, 2)
    sampledPeakProcessTreeWorkingBytes = $peakBytes
    samples = $samples
    outputBytes = (Get-Item -LiteralPath $destination).Length
    sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $destination).Hash
    media = ($metadata -join [Environment]::NewLine | ConvertFrom-Json)
} | ConvertTo-Json -Depth 6

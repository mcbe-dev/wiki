# Read OS counters only. Start this against the process running the trial world.
param(
    [Parameter(Mandatory)][int]$GameId,
    [ValidateRange(5, 3600)][int]$Seconds = 115
)
$ErrorActionPreference = 'Stop'
$game = Get-Process -Id $GameId
if ($game.ProcessName -ne 'Minecraft.Windows') { throw 'Expected Minecraft.Windows' }
$start = $game.StartTime
$clock = [System.Diagnostics.Stopwatch]::StartNew()
for ($i = 0; $i -le $Seconds; $i++) {
    $wait = 1000 * $i - $clock.ElapsedMilliseconds
    if ($wait -gt 0) { Start-Sleep -Milliseconds $wait }
    $game.Refresh()
    if ($game.HasExited -or $game.StartTime -ne $start) { throw 'Game ended' }
    [ordered]@{
        time = [System.DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        privateKiB = [long]($game.PrivateMemorySize64 / 1024)
        workingKiB = [long]($game.WorkingSet64 / 1024)
        cpuMs = [long]$game.TotalProcessorTime.TotalMilliseconds
    } | ConvertTo-Json -Compress
}

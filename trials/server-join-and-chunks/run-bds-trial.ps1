param(
    [Parameter(Mandatory = $false)]
    [string]$BdsDir = 'C:\Users\user\.gemini\antigravity\brain\90380eef-b3b2-4c48-96c1-f1cfd7d1ed6e\scratch\bds-trial-12671',

    [Parameter(Mandatory = $false)]
    [string]$OutDir = '',

    [Parameter(Mandatory = $false)]
    [int]$BootTimeoutSeconds = 45,

    [Parameter(Mandatory = $false)]
    [int]$StopTimeoutSeconds = 15,

    [Parameter(Mandatory = $false)]
    [int]$CommandWaitMs = 1500
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($OutDir)) {
    $OutDir = $PSScriptRoot
}
if ([string]::IsNullOrWhiteSpace($OutDir)) {
    $OutDir = Split-Path -Parent $MyInvocation.MyCommand.Path
}

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$exePath = Join-Path $BdsDir 'bedrock_server.exe'
$propsPath = Join-Path $BdsDir 'server.properties'
$limitPath = Join-Path $BdsDir 'packetlimitconfig.json'

if (-not (Test-Path -LiteralPath $exePath)) {
    throw "bedrock_server.exe not found in: $BdsDir"
}

if (-not (Test-Path -LiteralPath $OutDir)) {
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
}

$origProps = [System.IO.File]::ReadAllText($propsPath, $Utf8NoBom)
$origLimit = [System.IO.File]::ReadAllText($limitPath, $Utf8NoBom)
$origLimitObj = $origLimit | ConvertFrom-Json

$baseOverrides = [ordered]@{
    'server-port'            = '19532'
    'online-mode'            = 'false'
    'allow-list'             = 'false'
    'enable-lan-visibility'  = 'false'
    'level-name'             = 'trial-world'
    'server-name'            = 'wiki-trial-12671'
}

function Write-Utf8Lf {
    param([string]$Path, [string]$Text)
    $normalized = $Text -replace "`r`n", "`n" -replace "`r", "`n"
    [System.IO.File]::WriteAllText($Path, $normalized, $Utf8NoBom)
}

function Build-ServerProperties {
    param(
        [string]$Template,
        [System.Collections.IDictionary]$Overrides
    )
    $lines = ($Template -replace "`r`n", "`n" -replace "`r", "`n") -split "`n"
    $applied = @{}
    $outLines = New-Object System.Collections.Generic.List[string]
    foreach ($line in $lines) {
        $matched = $false
        if ($line -match '^([A-Za-z0-9._-]+)=') {
            $key = $matches[1]
            if ($Overrides.Contains($key)) {
                $outLines.Add("$key=$($Overrides[$key])")
                $applied[$key] = $true
                $matched = $true
            }
        }
        if (-not $matched) {
            $outLines.Add($line)
        }
    }
    foreach ($key in $Overrides.Keys) {
        if (-not $applied.ContainsKey($key)) {
            $outLines.Add("$key=$($Overrides[$key])")
        }
    }
    return ($outLines -join "`n")
}

function Build-PacketLimitConfig {
    param(
        [double]$DrainRatePerSec,
        [int]$MaxBucketSize,
        [int[]]$ExtraPacketIds = @(175, 69)
    )
    $groups = New-Object System.Collections.Generic.List[object]
    foreach ($g in $origLimitObj.limitGroups) {
        $groups.Add([ordered]@{
            minecraftPacketIds = @($g.minecraftPacketIds)
            algorithm = [ordered]@{
                name = $g.algorithm.name
                params = [ordered]@{
                    drainRatePerSec = $g.algorithm.params.drainRatePerSec
                    maxBucketSize   = $g.algorithm.params.maxBucketSize
                }
            }
        })
    }
    $groups.Add([ordered]@{
        minecraftPacketIds = @($ExtraPacketIds)
        algorithm = [ordered]@{
            name = 'BucketPacketLimitAlgorithm'
            params = [ordered]@{
                drainRatePerSec = $DrainRatePerSec
                maxBucketSize   = $MaxBucketSize
            }
        }
    })
    $obj = [ordered]@{ limitGroups = $groups.ToArray() }
    return ($obj | ConvertTo-Json -Depth 8)
}

function Read-NewLines {
    param(
        [string]$Path,
        [ref]$Offset
    )
    $result = New-Object System.Collections.Generic.List[string]
    if (-not (Test-Path -LiteralPath $Path)) {
        return $result.ToArray()
    }
    $fs = [System.IO.File]::Open($Path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    try {
        if ($fs.Length -le $Offset.Value) {
            return $result.ToArray()
        }
        $fs.Seek($Offset.Value, [System.IO.SeekOrigin]::Begin) | Out-Null
        $sr = New-Object System.IO.StreamReader($fs, $Utf8NoBom)
        try {
            $chunk = $sr.ReadToEnd()
            $Offset.Value = $fs.Position
        } finally {
            $sr.Dispose()
        }
    } finally {
        $fs.Dispose()
    }
    if (-not [string]::IsNullOrEmpty($chunk)) {
        $norm = $chunk -replace "`r`n", "`n" -replace "`r", "`n"
        foreach ($l in ($norm -split "`n")) {
            if ($l.Length -gt 0) {
                $result.Add($l)
            }
        }
    }
    return $result.ToArray()
}

function Start-BdsSession {
    param(
        [string]$CaseName,
        [System.Collections.IDictionary]$CaseOverrides,
        [string]$PacketLimitJson = $null
    )
    $merged = [ordered]@{}
    foreach ($k in $baseOverrides.Keys) { $merged[$k] = $baseOverrides[$k] }
    foreach ($k in $CaseOverrides.Keys) { $merged[$k] = $CaseOverrides[$k] }

    Write-Utf8Lf -Path $propsPath -Text (Build-ServerProperties -Template $origProps -Overrides $merged)
    if ($null -ne $PacketLimitJson) {
        Write-Utf8Lf -Path $limitPath -Text $PacketLimitJson
    } else {
        Write-Utf8Lf -Path $limitPath -Text $origLimit
    }

    $stamp = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    $stdoutFile = Join-Path $BdsDir "tmp-out-$CaseName-$stamp.log"
    $stderrFile = Join-Path $BdsDir "tmp-err-$CaseName-$stamp.log"

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $exePath
    $psi.WorkingDirectory = $BdsDir
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.CreateNoWindow = $true
    $psi.StandardOutputEncoding = $Utf8NoBom
    $psi.StandardErrorEncoding = $Utf8NoBom

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi

    $outStream = [System.IO.File]::Open($stdoutFile, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite)
    $errStream = [System.IO.File]::Open($stderrFile, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite)
    $outWriter = New-Object System.IO.StreamWriter($outStream, $Utf8NoBom)
    $errWriter = New-Object System.IO.StreamWriter($errStream, $Utf8NoBom)
    $outWriter.AutoFlush = $true
    $errWriter.AutoFlush = $true

    $outSync = [System.IO.TextWriter]::Synchronized($outWriter)
    $errSync = [System.IO.TextWriter]::Synchronized($errWriter)

    $outSub = Register-ObjectEvent -InputObject $proc -EventName OutputDataReceived -MessageData $outSync -Action {
        if ($null -ne $EventArgs.Data) {
            $Event.MessageData.WriteLine($EventArgs.Data)
        }
    }
    $errSub = Register-ObjectEvent -InputObject $proc -EventName ErrorDataReceived -MessageData $errSync -Action {
        if ($null -ne $EventArgs.Data) {
            $Event.MessageData.WriteLine($EventArgs.Data)
        }
    }

    $startedAt = [DateTime]::UtcNow.ToString('o')
    [void]$proc.Start()
    $proc.BeginOutputReadLine()
    $proc.BeginErrorReadLine()

    $outOffset = [long]0
    $errOffset = [long]0
    $bootOut = New-Object System.Collections.Generic.List[string]
    $bootErr = New-Object System.Collections.Generic.List[string]
    $serverStarted = $false
    $deadline = [DateTime]::UtcNow.AddSeconds($BootTimeoutSeconds)

    while ([DateTime]::UtcNow -lt $deadline) {
        Start-Sleep -Milliseconds 250
        foreach ($l in (Read-NewLines -Path $stdoutFile -Offset ([ref]$outOffset))) {
            $bootOut.Add($l)
            if ($l -match 'Server started\.') { $serverStarted = $true }
        }
        foreach ($l in (Read-NewLines -Path $stderrFile -Offset ([ref]$errOffset))) {
            $bootErr.Add($l)
        }
        if ($serverStarted) {
            Start-Sleep -Milliseconds 500
            foreach ($l in (Read-NewLines -Path $stdoutFile -Offset ([ref]$outOffset))) { $bootOut.Add($l) }
            foreach ($l in (Read-NewLines -Path $stderrFile -Offset ([ref]$errOffset))) { $bootErr.Add($l) }
            break
        }
        if ($proc.HasExited) {
            break
        }
    }

    return [ordered]@{
        CaseName      = $CaseName
        Overrides     = $CaseOverrides
        StartedAtUtc  = $startedAt
        ServerStarted = $serverStarted
        Process       = $proc
        StdoutFile    = $stdoutFile
        StderrFile    = $stderrFile
        OutWriter     = $outWriter
        ErrWriter     = $errWriter
        OutSub        = $outSub
        ErrSub        = $errSub
        OutOffset     = $outOffset
        ErrOffset     = $errOffset
        BootStdout    = $bootOut.ToArray()
        BootStderr    = $bootErr.ToArray()
    }
}

function Invoke-BdsCommand {
    param(
        [System.Collections.IDictionary]$Session,
        [string]$Command,
        [int]$WaitMs = $CommandWaitMs
    )
    $proc = $Session.Process
    $outOffset = [long]$Session.OutOffset
    $errOffset = [long]$Session.ErrOffset
    $linesOut = New-Object System.Collections.Generic.List[string]
    $linesErr = New-Object System.Collections.Generic.List[string]

    if (-not $proc.HasExited) {
        $proc.StandardInput.WriteLine($Command)
        $proc.StandardInput.Flush()
    }
    Start-Sleep -Milliseconds $WaitMs

    foreach ($l in (Read-NewLines -Path $Session.StdoutFile -Offset ([ref]$outOffset))) { $linesOut.Add($l) }
    foreach ($l in (Read-NewLines -Path $Session.StderrFile -Offset ([ref]$errOffset))) { $linesErr.Add($l) }
    $Session.OutOffset = $outOffset
    $Session.ErrOffset = $errOffset

    return [ordered]@{
        command = $Command
        stdout  = $linesOut.ToArray()
        stderr  = $linesErr.ToArray()
    }
}

function Stop-BdsSession {
    param([System.Collections.IDictionary]$Session)
    $proc = $Session.Process
    $forcedKill = $false
    $stopOut = New-Object System.Collections.Generic.List[string]
    $stopErr = New-Object System.Collections.Generic.List[string]
    $outOffset = [long]$Session.OutOffset
    $errOffset = [long]$Session.ErrOffset

    try {
        if (-not $proc.HasExited) {
            try {
                $proc.StandardInput.WriteLine('stop')
                $proc.StandardInput.Flush()
            } catch {}
            $exited = $proc.WaitForExit($StopTimeoutSeconds * 1000)
            if (-not $exited) {
                $forcedKill = $true
                $proc.Kill()
                [void]$proc.WaitForExit(5000)
            }
        }
        Start-Sleep -Milliseconds 300
        foreach ($l in (Read-NewLines -Path $Session.StdoutFile -Offset ([ref]$outOffset))) { $stopOut.Add($l) }
        foreach ($l in (Read-NewLines -Path $Session.StderrFile -Offset ([ref]$errOffset))) { $stopErr.Add($l) }
    } finally {
        try { Unregister-Event -SubscriptionId $Session.OutSub.Id -Force -ErrorAction SilentlyContinue } catch {}
        try { Unregister-Event -SubscriptionId $Session.ErrSub.Id -Force -ErrorAction SilentlyContinue } catch {}
        try { Remove-Job -Id $Session.OutSub.Id -Force -ErrorAction SilentlyContinue } catch {}
        try { Remove-Job -Id $Session.ErrSub.Id -Force -ErrorAction SilentlyContinue } catch {}
        try { $Session.OutWriter.Dispose() } catch {}
        try { $Session.ErrWriter.Dispose() } catch {}
        try { Remove-Item -LiteralPath $Session.StdoutFile -Force -ErrorAction SilentlyContinue } catch {}
        try { Remove-Item -LiteralPath $Session.StderrFile -Force -ErrorAction SilentlyContinue } catch {}
    }

    $exitCode = $null
    if ($proc.HasExited) { $exitCode = $proc.ExitCode }
    $proc.Dispose()

    return [ordered]@{
        stoppedAtUtc = [DateTime]::UtcNow.ToString('o')
        forcedKill   = $forcedKill
        exitCode     = $exitCode
        stopStdout   = $stopOut.ToArray()
        stopStderr   = $stopErr.ToArray()
    }
}

$logLines = New-Object System.Collections.Generic.List[string]
function Add-LogSection {
    param(
        [string]$Title,
        [string[]]$Stdout,
        [string[]]$Stderr
    )
    $logLines.Add("=== $Title ===")
    foreach ($l in $Stdout) { $logLines.Add("[STDOUT] $l") }
    foreach ($l in $Stderr) { $logLines.Add("[STDERR] $l") }
    $logLines.Add('')
}

$results = [ordered]@{
    schemaVersion = 1
    measuredAtUtc = [DateTime]::UtcNow.ToString('o')
    target = [ordered]@{
        product  = 'Minecraft Bedrock Dedicated Server (Windows)'
        version  = '1.26.71.1'
        exeSha256 = (Get-FileHash -LiteralPath $exePath -Algorithm SHA256).Hash
        exeBytes  = (Get-Item -LiteralPath $exePath).Length
        bdsDir    = $BdsDir
    }
    baseOverrides = $baseOverrides
    defaultBoot   = $null
    packetLimitReload = New-Object System.Collections.Generic.List[object]
    propertiesClamping = New-Object System.Collections.Generic.List[object]
}

$activeSession = $null

try {
    # 1. Default boot + packetlimitconfig.json live reload tests
    Write-Host '[1/9] Running default_boot + reloadpacketlimitconfig tests...'
    $activeSession = Start-BdsSession -CaseName 'default_boot' -CaseOverrides @{}
    Add-LogSection -Title 'case: default_boot (startup)' -Stdout $activeSession.BootStdout -Stderr $activeSession.BootStderr

    $results.defaultBoot = [ordered]@{
        startedAtUtc  = $activeSession.StartedAtUtc
        serverStarted = $activeSession.ServerStarted
        bootStdout    = $activeSession.BootStdout
        bootStderr    = $activeSession.BootStderr
        shutdown      = $null
    }

    $reloadCases = @(
        [ordered]@{ name = 'valid_custom_175_69'; drainRatePerSec = 20;    maxBucketSize = 40;    expectValid = $true  },
        [ordered]@{ name = 'drain_rate_neg_1';    drainRatePerSec = -1;    maxBucketSize = 40;    expectValid = $false },
        [ordered]@{ name = 'drain_rate_10001';    drainRatePerSec = 10001; maxBucketSize = 40;    expectValid = $false },
        [ordered]@{ name = 'max_bucket_0';        drainRatePerSec = 20;    maxBucketSize = 0;     expectValid = $false },
        [ordered]@{ name = 'max_bucket_10001';    drainRatePerSec = 20;    maxBucketSize = 10001; expectValid = $false }
    )

    foreach ($rc in $reloadCases) {
        $cfgJson = Build-PacketLimitConfig -DrainRatePerSec $rc.drainRatePerSec -MaxBucketSize $rc.maxBucketSize -ExtraPacketIds @(175, 69)
        Write-Utf8Lf -Path $limitPath -Text $cfgJson
        $cmdRes = Invoke-BdsCommand -Session $activeSession -Command 'reloadpacketlimitconfig' -WaitMs 1500
        Add-LogSection -Title "reloadpacketlimitconfig: $($rc.name) (ids=[175,69], drain=$($rc.drainRatePerSec), max=$($rc.maxBucketSize))" -Stdout $cmdRes.stdout -Stderr $cmdRes.stderr
        $results.packetLimitReload.Add([ordered]@{
            name            = $rc.name
            packetIds       = @(175, 69)
            drainRatePerSec = $rc.drainRatePerSec
            maxBucketSize   = $rc.maxBucketSize
            expectValid     = $rc.expectValid
            stdout          = $cmdRes.stdout
            stderr          = $cmdRes.stderr
        })
    }

    # Restore shipped config and verify reload
    Write-Utf8Lf -Path $limitPath -Text $origLimit
    $restoreRes = Invoke-BdsCommand -Session $activeSession -Command 'reloadpacketlimitconfig' -WaitMs 1500
    Add-LogSection -Title 'reloadpacketlimitconfig: restore_shipped' -Stdout $restoreRes.stdout -Stderr $restoreRes.stderr
    $results.packetLimitReload.Add([ordered]@{
        name        = 'restore_shipped'
        packetIds   = @()
        expectValid = $true
        stdout      = $restoreRes.stdout
        stderr      = $restoreRes.stderr
    })

    $stopInfo = Stop-BdsSession -Session $activeSession
    $activeSession = $null
    $results.defaultBoot.shutdown = $stopInfo
    Add-LogSection -Title 'case: default_boot (shutdown)' -Stdout $stopInfo.stopStdout -Stderr $stopInfo.stopStderr

    # 2. server.properties clamping / startup behavior tests
    $clampCases = @(
        [ordered]@{ name = 'view_distance_2';        overrides = [ordered]@{ 'view-distance' = '2' } },
        [ordered]@{ name = 'tick_distance_2';        overrides = [ordered]@{ 'tick-distance' = '2' } },
        [ordered]@{ name = 'tick_distance_20';       overrides = [ordered]@{ 'tick-distance' = '20' } },
        [ordered]@{ name = 'compression_snappy_512'; overrides = [ordered]@{ 'compression-algorithm' = 'snappy'; 'compression-threshold' = '512' } },
        [ordered]@{ name = 'compression_zlib_0';     overrides = [ordered]@{ 'compression-algorithm' = 'zlib'; 'compression-threshold' = '0' } },
        [ordered]@{ name = 'compression_zlib_1';     overrides = [ordered]@{ 'compression-algorithm' = 'zlib'; 'compression-threshold' = '1' } },
        [ordered]@{ name = 'max_threads_2';          overrides = [ordered]@{ 'max-threads' = '2' } },
        [ordered]@{ name = 'max_threads_8';          overrides = [ordered]@{ 'max-threads' = '8' } }
    )

    $idx = 2
    foreach ($cc in $clampCases) {
        Write-Host "[$idx/9] Running $($cc.name)..."
        $activeSession = Start-BdsSession -CaseName $cc.name -CaseOverrides $cc.overrides
        $bootStartedAt = $activeSession.StartedAtUtc
        $bootOk        = $activeSession.ServerStarted
        $bootStdout    = $activeSession.BootStdout
        $bootStderr    = $activeSession.BootStderr
        Add-LogSection -Title "case: $($cc.name) (startup)" -Stdout $bootStdout -Stderr $bootStderr
        $stopInfo = Stop-BdsSession -Session $activeSession
        $activeSession = $null
        Add-LogSection -Title "case: $($cc.name) (shutdown)" -Stdout $stopInfo.stopStdout -Stderr $stopInfo.stopStderr

        $results.propertiesClamping.Add([ordered]@{
            name          = $cc.name
            overrides     = $cc.overrides
            startedAtUtc  = $bootStartedAt
            serverStarted = $bootOk
            bootStdout    = $bootStdout
            bootStderr    = $bootStderr
            shutdown      = $stopInfo
        })
        $idx++
    }
} finally {
    if ($null -ne $activeSession) {
        try { [void](Stop-BdsSession -Session $activeSession) } catch {}
        $activeSession = $null
    }
    Write-Utf8Lf -Path $propsPath -Text $origProps
    Write-Utf8Lf -Path $limitPath -Text $origLimit
}

$jsonOutPath = Join-Path $OutDir 'bds-1-26-71-results.json'
$logOutPath  = Join-Path $OutDir 'bds-1-26-71-logs.txt'

Write-Utf8Lf -Path $jsonOutPath -Text ($results | ConvertTo-Json -Depth 10)
Write-Utf8Lf -Path $logOutPath -Text ($logLines -join "`n")

$remaining = Get-Process -Name bedrock_server -ErrorAction SilentlyContinue
if ($remaining) {
    Write-Warning "Remaining bedrock_server process detected: $($remaining.Id -join ', ')"
    exit 1
}

Write-Host "Done. Results saved to $jsonOutPath and $logOutPath. Zero bedrock_server processes running."

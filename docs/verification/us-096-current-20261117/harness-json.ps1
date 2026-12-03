# Work around the existing Rust table formatter panic for one large JSON cell.
# Scope: current shell via HARNESS_RUST_CLI; repository CLI remains unchanged.
$ErrorActionPreference = 'Stop'
$native = 'E:/repo/WingsTravel/scripts/bin/harness-cli.exe'
$arguments = @($args)
if ($arguments.Count -eq 3 -and $arguments[0] -eq 'query' -and $arguments[1] -eq 'sql' -and $arguments[2].StartsWith('SELECT json_group_array(json_object(')) {
    $query = $arguments[2].Replace('SELECT json_group_array(json_object(', 'SELECT json_object(')
    $query = $query.Replace(')) AS data FROM story', ') AS data FROM story')
    if ($query -eq $arguments[2] -or $query.Contains('json_group_array')) {
        throw 'Unexpected Harness query shape'
    }
    $output = @(& $native query sql $query)
    if ($LASTEXITCODE -ne 0) {
        throw "Harness per-row query failed: $LASTEXITCODE"
    }
    $rows = @($output | ForEach-Object { $_.Trim() } | Where-Object { $_.StartsWith('{') })
    if ($rows.Count -eq 0) {
        throw 'No Harness story rows returned'
    }
    $json = '[' + ($rows -join ',') + ']'
    $parsed = ConvertFrom-Json -InputObject $json
    if ($parsed.Count -ne $rows.Count -or @($parsed | Where-Object id -eq 'US-096').Count -ne 1) {
        throw "Harness row validation failed: rows=$($rows.Count), parsed=$($parsed.Count), US096=$(@($parsed | Where-Object id -eq 'US-096').Count)"
    }
    Write-Output 'data'
    Write-Output '----'
    Write-Output $json
} else {
    & $native @arguments
    exit $LASTEXITCODE
}



Start-Sleep -Seconds 86400

# Stop ssh tunnel
Get-WmiObject Win32_Process -Filter "CommandLine LIKE '%localhost.run%'" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

# Stop node process running Next on port 3001
$processIds = (Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue).OwningProcess
if ($processIds) {
    foreach ($pid in $processIds) {
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
}

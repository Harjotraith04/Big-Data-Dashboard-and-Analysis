$baseUrl = "https://d37ci6vzurychx.cloudfront.net/trip-data"
$clickhouseUrl = "http://localhost:8123/"
$maxStorageGB = 30
$maxStorageBytes = $maxStorageGB * 1GB
$years = 2023..2010
$loadedMonths = 0
$failedMonths = 0

Write-Host "=== NYC Taxi Data Loader ===" -ForegroundColor Cyan
Write-Host "Target: $maxStorageGB GB | CH-UI: http://localhost:5521"
Write-Host ""

function Get-StorageGB {
    $result = curl.exe -s "$clickhouseUrl" -d "SELECT sum(bytes_on_disk)/1073741824 FROM system.parts WHERE database='nyc_taxi' AND active"
    if ($result -match '^\d+\.?\d*$') { return [double]$result }
    return 0
}

foreach ($year in $years) {
    Write-Host "`n=== Year $year ===" -ForegroundColor Yellow
    foreach ($month in 1..12) {
        $storageGB = Get-StorageGB
        if ($storageGB -ge $maxStorageGB) {
            Write-Host "`nStorage limit reached: $([math]::Round($storageGB,2)) GB" -ForegroundColor Green
            $rows = curl.exe -s "$clickhouseUrl" -d "SELECT count(*) FROM nyc_taxi.trips"
            Write-Host "Total rows: $rows"
            Write-Host "Data available at: http://localhost:5521" -ForegroundColor Cyan
            exit 0
        }
        $monthStr = $month.ToString("00")
        $file = "yellow_tripdata_$year-$monthStr.parquet"
        Write-Host "[$year-$monthStr] Loading (Current: $([math]::Round($storageGB,2)) GB)..." -NoNewline
        $query = "INSERT INTO nyc_taxi.trips SELECT * FROM url('$baseUrl/$file', 'Parquet')"
        $result = curl.exe -s "$clickhouseUrl" -d $query 2>&1
        if ($LASTEXITCODE -eq 0 -and -not ($result -match "Code:")) {
            $loadedMonths++
            Write-Host " OK" -ForegroundColor Green
        } else {
            $failedMonths++
            Write-Host " SKIP" -ForegroundColor DarkGray
        }
        Start-Sleep -Milliseconds 100
    }
}
Write-Host "`n=== Complete ===" -ForegroundColor Cyan
Write-Host "Storage: $([math]::Round((Get-StorageGB),2)) GB | Loaded: $loadedMonths months"

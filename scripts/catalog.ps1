$ErrorActionPreference = 'Stop'
$sourceUri = 'https://raw.githubusercontent.com/duanxr/PTCG-CHS-Datasets/main/ptcg_chs_infos.json'
$response = Invoke-WebRequest -Uri $sourceUri -UseBasicParsing -TimeoutSec 90
$content = [Text.Encoding]::UTF8.GetString($response.RawContentStream.ToArray())
$catalog = $content | ConvertFrom-Json
$target = @($catalog.collections | Where-Object { $_.commodityCode -ceq 'CSV10.5C' })
if ($target.Count -ne 1 -or $target[0].id -ne 534) {
    throw 'Expected exactly one CSV10.5C collection (534).'
}
$records = foreach ($item in $target[0].cards) {
    $info = $item.details
    [ordered]@{
        sourceId = [string]$item.id
        name = [string]$item.name
        number = [string]$info.collectionNumber
        rarity = [string]$info.rarityText
        rarityCode = [string]$info.rarity
        type = [string]$info.cardTypeText
        imagePath = [string]$item.image
    }
}
$uniqueIds = @($records | ForEach-Object { $_.sourceId + '-' + $_.rarity } | Sort-Object -Unique)
if ($records.Count -lt 334 -or $uniqueIds.Count -ne $records.Count) {
    throw "Unexpected catalog size: $($records.Count) records / $($uniqueIds.Count) IDs"
}
$directory = Join-Path (Split-Path $PSScriptRoot -Parent) 'local-data'
New-Item -Path $directory -ItemType Directory -Force | Out-Null
$file = Join-Path $directory 'CSV10.5C.json'
$rows = $records | ForEach-Object { ConvertTo-Json -InputObject $_ -Compress }
[IO.File]::WriteAllText($file, "[`n" + ($rows -join ",`n") + "`n]`n", [Text.UTF8Encoding]::new($false))
Write-Output "CSV10.5C: $($records.Count) records"
$rows | Select-Object -First 2
$records | Group-Object { $_.rarity } | Select-Object Name, Count

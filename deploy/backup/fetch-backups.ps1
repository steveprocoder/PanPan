# Helper, not on class diagram - copies the Pi's database backups to this PC, in case the Pi or its SD card dies.
#   powershell -ExecutionPolicy Bypass -File deploy\backup\fetch-backups.ps1           copy them now
#   powershell -ExecutionPolicy Bypass -File deploy\backup\fetch-backups.ps1 -Daily    and every day from now on
# Needs an SSH key that logs in to the Pi without a password, and the same network as the Pi.
param(
  [switch]$Daily,
  [string]$Pi = 'pi@panpanpi.local',
  [string]$Folder = (Join-Path $env:USERPROFILE 'PanPan backups')
)
$ErrorActionPreference = 'Stop'
$keep = 60

New-Item -ItemType Directory -Force $Folder | Out-Null
$there = @(ssh -o BatchMode=yes -o ConnectTimeout=15 $Pi 'ls /var/backups/panpan')
if ($LASTEXITCODE -ne 0) { throw "Can't reach the backups on $Pi. Is this PC on the same network?" }
$new = @($there | Where-Object { $_ -match '^panpan-[0-9-]+\.sqlite3\.gz$' -and -not (Test-Path (Join-Path $Folder $_)) })
foreach ($name in $new) {
  # Under another name until it is whole, so a broken connection never leaves half a backup
  $part = Join-Path $Folder "$name.part"
  scp -q -o BatchMode=yes "${Pi}:/var/backups/panpan/$name" $part
  if ($LASTEXITCODE -ne 0) { throw "Copying $name failed." }
  Move-Item -Force $part (Join-Path $Folder $name)
}
$here = @(Get-ChildItem $Folder -Filter 'panpan-*.sqlite3.gz' | Sort-Object Name -Descending)
$here | Select-Object -Skip $keep | Remove-Item
Write-Host "$($new.Count) new. $([Math]::Min($here.Count, $keep)) backups in $Folder"
if ($here.Count -eq 0) { Write-Warning 'The Pi has no backups yet: run deploy/backup/setup.sh on it.' }
elseif ([datetime]::ParseExact($here[0].Name.Substring(7, 10), 'yyyy-MM-dd', $null) -lt (Get-Date).AddDays(-3)) { Write-Warning 'The newest backup is more than 2 days old. On the Pi: journalctl -u panpan-backup' }

if ($Daily) {
  # A copy outside the repository, so switching branches can't take it away
  $copy = Join-Path $Folder 'fetch-backups.ps1'
  if ($PSCommandPath -ne $copy) { Copy-Item -Force $PSCommandPath $copy }
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$copy`" -Pi `"$Pi`" -Folder `"$Folder`""
  $when = New-ScheduledTaskTrigger -Daily -At '12:00'
  # If the PC was off at noon, it runs when the PC is next on
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
  Register-ScheduledTask -TaskName 'PanPan backups' -Action $action -Trigger $when -Settings $settings -Force | Out-Null
  Write-Host 'It now runs every day at noon (Task Scheduler: PanPan backups).'
}

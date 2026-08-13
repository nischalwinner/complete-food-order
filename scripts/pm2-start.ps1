# Start pm2-managed processes and save the process list
param (
    [string]$ecosystem = "ecosystem.config.js"
)

Write-Output "Starting apps with pm2 using $ecosystem"
pnpm --version > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "pnpm not found in PATH. Install pnpm before running this script."
    exit 1
}

npm list -g pm2 > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Output "pm2 not installed globally; installing temporarily..."
    npm install -g pm2
}

pm2 start $ecosystem
pm2 save

Write-Output "PM2 processes started and saved. Use 'pm2 status' to view." 

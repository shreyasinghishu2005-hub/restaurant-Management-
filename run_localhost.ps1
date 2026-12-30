# Smart Restaurant Management System — One-Command Localhost Launcher
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path "backend\.env") -and (Test-Path "backend\.env.example")) {
    Copy-Item "backend\.env.example" "backend\.env"
}

if (-not (Test-Path "frontend\.env.local") -and (Test-Path "frontend\.env.example")) {
    Copy-Item "frontend\.env.example" "frontend\.env.local"
}

if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Installing backend dependencies..."
    npm --prefix backend install
}

if (-not (Test-Path "backend\dist\src\main.js")) {
    Write-Host "Generating Prisma client and building backend..."
    npm --prefix backend run prisma:generate
    npm --prefix backend run build
}

if (-not (Test-Path "backend\prisma\smart_rms.db")) {
    Write-Host "Initializing local SQLite database and seeding sample data..."
    npm --prefix backend run prisma:push
    npm --prefix backend run prisma:seed
}

if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..."
    npm --prefix frontend install
}

if (-not (Test-Path "frontend\.next\BUILD_ID")) {
    Write-Host "Building Next.js frontend..."
    npm --prefix frontend run build
}

Write-Host "Starting Smart RMS Backend API on http://127.0.0.1:4001/api (Swagger: /api/docs)..."
$backendProc = Start-Process -FilePath "node" -ArgumentList "--env-file=.env","dist/src/main.js" -WorkingDirectory "$PSScriptRoot\backend" -PassThru -NoNewWindow

try {
    Write-Host "Starting Smart RMS Frontend on http://127.0.0.1:3001 ..."
    npm --prefix frontend run start
}
finally {
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force
    }
}

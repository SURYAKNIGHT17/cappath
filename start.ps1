$ErrorActionPreference = "Stop"

$currentDir = Get-Location

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " Starting AI Comic Generator" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Start Frontend
Write-Host "`n[1/2] Setting up Frontend..." -ForegroundColor Yellow
Set-Location -Path "$currentDir\comic-generator-frontend"

Write-Host "Installing NPM dependencies (this might take a minute)..."
npm install

Write-Host "Starting Vite frontend in a new window..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$currentDir\comic-generator-frontend`"; npm run dev"

# 2. Start Backend
Write-Host "`n[2/2] Setting up Backend..." -ForegroundColor Yellow
Set-Location -Path "$currentDir\comic-generator-frontend\backend"

if (-not (Test-Path "venv")) {
    Write-Host "Creating Python virtual environment..."
    python -m venv venv
}

Write-Host "Installing Python dependencies..."
& ".\venv\Scripts\python.exe" -m pip install -r requirements.txt

Write-Host "Starting FastAPI backend in a new window..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$currentDir\comic-generator-frontend\backend`"; .\venv\Scripts\activate; uvicorn app.main:app --reload"

Set-Location -Path $currentDir

Write-Host "`n=========================================" -ForegroundColor Green
Write-Host " All services are starting up!" -ForegroundColor Green
Write-Host " Your terminal windows will open for the frontend and backend." -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Green

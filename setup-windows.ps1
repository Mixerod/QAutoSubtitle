$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RepoZipUrl = 'https://github.com/Mixerod/QAutoSubtitle/archive/refs/heads/main.zip'

function Test-IsAdmin {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Refresh-EnvPath {
    $machinePath = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machinePath;$userPath"
}

function Install-NodeLts {
    Write-Host '[1/4] Dang kiem tra Node.js...' -ForegroundColor Cyan
    if (Get-Command node -ErrorAction SilentlyContinue) {
        Write-Host "Da co Node.js $(node -v)" -ForegroundColor Green
        return
    }

    if (-not (Test-IsAdmin)) {
        Write-Host 'Can quyen Administrator de tu dong cai Node.js. Dang mo cua so xin quyen...' -ForegroundColor Yellow
        $argList = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
        Start-Process powershell -Verb RunAs -ArgumentList $argList
        exit 0
    }

    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        Write-Host 'Dang cai Node.js LTS qua winget...' -ForegroundColor Cyan
        & winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements --silent
        Refresh-EnvPath
        if (Get-Command node -ErrorAction SilentlyContinue) {
            Write-Host "Da cai xong Node.js $(node -v)" -ForegroundColor Green
            return
        }
    }

    Write-Host 'Dang tai bo cai Node.js LTS truc tiep tu nodejs.org...' -ForegroundColor Cyan
    $index = Invoke-RestMethod -Uri 'https://nodejs.org/dist/index.json'
    $lts = $index | Where-Object { $_.lts -ne $false } | Select-Object -First 1
    $arch = if ([Environment]::Is64BitOperatingSystem) { 'x64' } else { 'x86' }
    $version = $lts.version
    $msiUrl = "https://nodejs.org/dist/$version/node-$version-$arch.msi"
    $msiPath = Join-Path $env:TEMP "node-$version-$arch.msi"

    Invoke-WebRequest -Uri $msiUrl -OutFile $msiPath
    Write-Host 'Dang cai dat Node.js (vui long cho)...' -ForegroundColor Cyan
    $proc = Start-Process msiexec.exe -ArgumentList "/i `"$msiPath`" /qn /norestart" -Wait -PassThru
    Remove-Item $msiPath -Force -ErrorAction SilentlyContinue

    if ($proc.ExitCode -ne 0) {
        throw "Cai dat Node.js that bai (ma loi $($proc.ExitCode))."
    }

    Refresh-EnvPath
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        throw 'Da cai Node.js nhung chua nhan PATH. Hay mo lai cua so moi va chay lai.'
    }
    Write-Host "Da cai xong Node.js $(node -v)" -ForegroundColor Green
}

function Ensure-ProjectDir {
    $currentDir = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
    if (Test-Path (Join-Path $currentDir 'package.json')) {
        return $currentDir
    }

    Write-Host '[2/4] Chua thay ma nguon du an. Dang tai tu GitHub (khong can Git)...' -ForegroundColor Cyan
    $targetParent = Join-Path $env:USERPROFILE 'QAutoSubtitle'
    $zipPath = Join-Path $env:TEMP 'QAutoSubtitle-main.zip'
    Invoke-WebRequest -Uri $RepoZipUrl -OutFile $zipPath

    $extractTemp = Join-Path $env:TEMP 'QAutoSubtitle-extract'
    if (Test-Path $extractTemp) { Remove-Item $extractTemp -Recurse -Force }
    Expand-Archive -Path $zipPath -DestinationPath $extractTemp -Force
    Remove-Item $zipPath -Force -ErrorAction SilentlyContinue

    $innerDir = Get-ChildItem -Path $extractTemp -Directory | Select-Object -First 1
    if (-not $innerDir) {
        throw 'Khong tim thay thu muc ma nguon sau khi giai nen.'
    }

    if (Test-Path $targetParent) {
        Copy-Item -Path (Join-Path $innerDir.FullName '*') -Destination $targetParent -Recurse -Force
    } else {
        Move-Item -Path $innerDir.FullName -Destination $targetParent
    }
    Remove-Item $extractTemp -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "Da tai du an ve: $targetParent" -ForegroundColor Green
    return $targetParent
}

try {
    Install-NodeLts
    $projectDir = Ensure-ProjectDir
    Set-Location $projectDir

    if (-not (Test-Path (Join-Path $projectDir 'node_modules'))) {
        Write-Host '[3/4] Dang cai dat thu vien du an (npm install)...' -ForegroundColor Cyan
        & npm install
        if ($LASTEXITCODE -ne 0) {
            throw 'npm install that bai. Kiem tra ket noi mang va thu lai.'
        }
    } else {
        Write-Host '[3/4] Thu vien da san sang.' -ForegroundColor Green
    }

    Write-Host '[4/4] Dang khoi dong QAutoSubtitle va mo trinh duyet...' -ForegroundColor Cyan
    Write-Host 'Luu y: Giu cua so nay mo trong luc su dung.' -ForegroundColor Yellow
    & npm run dev -- --port 5173 --open
}
catch {
    Write-Host ''
    Write-Host "[LOI] $($_.Exception.Message)" -ForegroundColor Red
    Read-Host 'Nhan Enter de thoat'
    exit 1
}

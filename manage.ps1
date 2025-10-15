# 🎯 Reservas IoT - Gestión PowerShell
# Script de compatibilidad para Windows PowerShell

param(
    [Parameter(Position=0)]
    [string]$Command,
    
    [Parameter(Position=1, ValueFromRemainingArguments=$true)]
    [string[]]$Arguments
)

function Show-WindowsHelp {
    Write-Host ""
    Write-Host "🚀 Reservas IoT - Gestión para Windows" -ForegroundColor Blue
    Write-Host "=====================================" -ForegroundColor Blue
    Write-Host ""
    Write-Host "💻 Opciones para ejecutar en Windows:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "1. 🦄 Git Bash (Recomendado):" -ForegroundColor Green
    Write-Host "   - Descargar: https://git-scm.com/download/win"
    Write-Host "   - Ejecutar: bash manage.sh"
    Write-Host ""
    Write-Host "2. 🐧 WSL (Windows Subsystem for Linux):" -ForegroundColor Green
    Write-Host "   - Instalar: wsl --install"
    Write-Host "   - Ejecutar: ./manage.sh"
    Write-Host ""
    Write-Host "3. 🔧 Docker Desktop:" -ForegroundColor Green
    Write-Host "   - Descargar: https://docker.com/products/docker-desktop"
    Write-Host "   - Usar comandos docker-compose directamente"
    Write-Host ""
    Write-Host "📋 Comandos básicos para Windows:" -ForegroundColor Cyan
    Write-Host "   docker-compose up -d          # Iniciar servicios"
    Write-Host "   docker-compose down           # Parar servicios"
    Write-Host "   docker-compose logs -f        # Ver logs"
    Write-Host "   docker ps                     # Ver contenedores"
    Write-Host ""
    Write-Host "🌐 URLs del sistema:" -ForegroundColor Cyan
    Write-Host "   Frontend:    http://localhost:80"
    Write-Host "   Backend:     http://localhost:3000"
    Write-Host "   Swagger:     http://localhost:3000/api-docs"
    Write-Host ""
}

function Test-Prerequisites {
    $missing = @()
    
    # Verificar Docker
    try {
        docker --version | Out-Null
    } catch {
        $missing += "Docker"
    }
    
    # Verificar Docker Compose
    try {
        docker-compose --version | Out-Null
    } catch {
        try {
            docker compose version | Out-Null
        } catch {
            $missing += "Docker Compose"
        }
    }
    
    # Verificar Git
    try {
        git --version | Out-Null
    } catch {
        $missing += "Git"
    }
    
    if ($missing.Count -gt 0) {
        Write-Host ""
        Write-Host "❌ Dependencias faltantes:" -ForegroundColor Red
        foreach ($dep in $missing) {
            Write-Host "   • $dep" -ForegroundColor Red
        }
        Write-Host ""
        Show-WindowsHelp
        return $false
    }
    
    return $true
}

function Open-ProjectUrls {
    param([string]$Target = "all")
    
    $urls = @{
        "frontend" = "http://localhost:80"
        "swagger" = "http://localhost:3000/api-docs"
        "health" = "http://localhost:3000/health"
        "backend" = "http://localhost:3000"
    }
    
    switch ($Target.ToLower()) {
        "frontend" { Start-Process $urls.frontend }
        "swagger" { Start-Process $urls.swagger }
        "health" { Start-Process $urls.health }
        "backend" { Start-Process $urls.backend }
        "all" {
            Start-Process $urls.frontend
            Start-Sleep 1
            Start-Process $urls.swagger
        }
        default {
            Write-Host "❌ Opción no válida. Usa: frontend, swagger, health, backend, all" -ForegroundColor Red
        }
    }
}

# Función principal
if (-not $Command) {
    Show-WindowsHelp
    exit
}

switch ($Command.ToLower()) {
    "help" { Show-WindowsHelp }
    "check" { 
        if (Test-Prerequisites) {
            Write-Host "✅ Todas las dependencias están instaladas" -ForegroundColor Green
        }
    }
    "start" {
        Write-Host "🚀 Iniciando servicios..." -ForegroundColor Blue
        docker-compose up -d
    }
    "stop" {
        Write-Host "🛑 Parando servicios..." -ForegroundColor Blue
        if ($Arguments -contains "--clean") {
            docker-compose down -v
        } else {
            docker-compose down
        }
    }
    "status" {
        Write-Host "📊 Estado de contenedores:" -ForegroundColor Blue
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    }
    "logs" {
        if ($Arguments.Count -gt 0) {
            docker-compose logs -f $Arguments[0]
        } else {
            docker-compose logs -f
        }
    }
    "open" {
        $target = if ($Arguments.Count -gt 0) { $Arguments[0] } else { "all" }
        Open-ProjectUrls -Target $target
    }
    "bash" {
        Write-Host "🦄 Intentando ejecutar con Git Bash..." -ForegroundColor Yellow
        bash manage.sh @Arguments
    }
    default {
        Write-Host "❌ Comando no reconocido: $Command" -ForegroundColor Red
        Write-Host ""
        Show-WindowsHelp
    }
}
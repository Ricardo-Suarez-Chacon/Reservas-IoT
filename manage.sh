#!/bin/bash

# 🎯 Reservas IoT - Gestión Interactiva Multi-Plataforma
# Script interactivo para gestión completa del proyecto
# Compatible con: Linux, macOS, Windows (Git Bash/WSL)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 🖥️ Detección del Sistema Operativo
detect_os() {
    case "$OSTYPE" in
        linux*)   OS="Linux" ;;
        darwin*)  OS="macOS" ;;
        cygwin*)  OS="Windows" ;;
        msys*)    OS="Windows" ;;
        mingw*)   OS="Windows" ;;
        *)        OS="Unknown" ;;
    esac
    
    # Detectar WSL en Windows
    if [[ -f /proc/version ]] && grep -q Microsoft /proc/version; then
        OS="WSL"
    fi
}

# 🔧 Configuración específica por plataforma
setup_platform() {
    detect_os
    
    case "$OS" in
        "Linux"|"WSL")
            DOCKER_CMD="docker"
            COMPOSE_CMD="docker-compose"
            CLEAR_CMD="clear"
            OPEN_CMD="xdg-open"
            ;;
        "macOS")
            DOCKER_CMD="docker"
            COMPOSE_CMD="docker-compose"
            CLEAR_CMD="clear"
            OPEN_CMD="open"
            ;;
        "Windows")
            DOCKER_CMD="docker"
            COMPOSE_CMD="docker-compose"
            CLEAR_CMD="cls"
            OPEN_CMD="start"
            ;;
        *)
            echo "⚠️  Sistema operativo no soportado: $OSTYPE"
            echo "📋 Sistemas soportados: Linux, macOS, Windows (Git Bash/WSL)"
            exit 1
            ;;
    esac
}

# 🎨 Configuración de colores (compatible con Windows)
setup_colors() {
    # Verificar si el terminal soporta colores
    if [[ -t 1 ]] && [[ "${TERM:-}" != "dumb" ]] && command -v tput >/dev/null 2>&1; then
        BLUE='\033[0;34m'
        GREEN='\033[0;32m'
        YELLOW='\033[1;33m'
        RED='\033[0;31m'
        CYAN='\033[0;36m'
        MAGENTA='\033[0;35m'
        WHITE='\033[1;37m'
        NC='\033[0m'
    else
        # Sin colores para terminales que no los soportan
        BLUE=''
        GREEN=''
        YELLOW=''
        RED=''
        CYAN=''
        MAGENTA=''
        WHITE=''
        NC=''
    fi
}

# 🔍 Verificación de dependencias por plataforma
check_dependencies() {
    local missing_deps=()
    
    # Docker
    if ! command -v $DOCKER_CMD >/dev/null 2>&1; then
        missing_deps+=("Docker")
    fi
    
    # Docker Compose
    if ! command -v $COMPOSE_CMD >/dev/null 2>&1; then
        # Intentar docker compose (nueva sintaxis)
        if ! $DOCKER_CMD compose version >/dev/null 2>&1; then
            missing_deps+=("Docker Compose")
        else
            COMPOSE_CMD="$DOCKER_CMD compose"
        fi
    fi
    
    # Git
    if ! command -v git >/dev/null 2>&1; then
        missing_deps+=("Git")
    fi
    
    if [[ ${#missing_deps[@]} -gt 0 ]]; then
        echo -e "${RED}❌ Dependencias faltantes:${NC}"
        for dep in "${missing_deps[@]}"; do
            echo -e "   • $dep"
        done
        echo ""
        show_installation_help
        return 1
    fi
    
    return 0
}

# 📖 Ayuda de instalación por plataforma
show_installation_help() {
    echo -e "${YELLOW}📋 Guías de instalación por plataforma:${NC}"
    echo ""
    
    case "$OS" in
        "Linux"|"WSL")
            echo -e "${CYAN}🐧 Linux/WSL:${NC}"
            echo "  sudo apt update && sudo apt install -y docker.io docker-compose git"
            echo "  sudo systemctl start docker && sudo usermod -aG docker \$USER"
            ;;
        "macOS")
            echo -e "${CYAN}🍎 macOS:${NC}"
            echo "  brew install docker docker-compose git"
            echo "  # O descargar Docker Desktop desde: https://docker.com/products/docker-desktop"
            ;;
        "Windows")
            echo -e "${CYAN}🪟 Windows:${NC}"
            echo "  1. Instalar Docker Desktop: https://docker.com/products/docker-desktop"
            echo "  2. Instalar Git Bash: https://git-scm.com/download/win"
            echo "  3. Reiniciar y ejecutar desde Git Bash"
            ;;
    esac
    echo ""
}

# 🖥️ Función de limpieza de pantalla universal
clear_screen() {
    if [[ "$OS" == "Windows" ]]; then
        cmd //c cls 2>/dev/null || clear
    else
        clear
    fi
}

# 🌐 Función para abrir URLs (multi-plataforma)
open_url() {
    local url="$1"
    case "$OS" in
        "Linux"|"WSL")
            if command -v xdg-open >/dev/null 2>&1; then
                xdg-open "$url" 2>/dev/null &
            else
                echo "💡 Abrir manualmente: $url"
            fi
            ;;
        "macOS")
            open "$url" 2>/dev/null &
            ;;
        "Windows")
            start "$url" 2>/dev/null &
            ;;
    esac
}

# Inicializar configuración de plataforma
setup_platform
setup_colors

# Header function
show_header() {
    echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║${WHITE}                   🚀 RESERVAS IoT MANAGER 🚀                   ${BLUE}║${NC}"
    echo -e "${BLUE}║${CYAN}                     Gestión Interactiva                        ${BLUE}║${NC}"
    echo -e "${BLUE}║${YELLOW}                    Sistema: $OS                               ${BLUE}║${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

# Status indicator
show_service_status() {
    echo -e "${BLUE}📊 Estado actual de los servicios:${NC}"
    echo -e "${BLUE}═══════════════════════════════════${NC}"
    
    local frontend_status="❌"
    local backend_status="❌"
    local db_status="❌"
    local mqtt_status="❌"
    local simulators_count=0
    
    # Check each service
    if $DOCKER_CMD ps -q --filter "name=^iot_frontend$" | grep -q .; then
        frontend_status="✅"
    fi
    
    if $DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q .; then
        backend_status="✅"
    fi
    
    if $DOCKER_CMD ps -q --filter "name=^postgres_db$" | grep -q .; then
        db_status="✅"
    fi
    
    if $DOCKER_CMD ps -q --filter "name=^mosquitto_broker$" | grep -q .; then
        mqtt_status="✅"
    fi
    
    # Count simulators
    simulators_count=$($DOCKER_CMD ps --format "{{.Names}}" | grep -c "^simulator-" 2>/dev/null || echo "0")
    
    echo -e "  ${frontend_status} Frontend     (Puerto 80)"
    echo -e "  ${backend_status} Backend      (Puerto 3000)"
    echo -e "  ${db_status} PostgreSQL   (Puerto 5432)"
    echo -e "  ${mqtt_status} MQTT Broker  (Puerto 1883/9001)"
    echo -e "  🤖 Simuladores: ${simulators_count} activos"
    echo ""
}

# Main menu
show_main_menu() {
    clear_screen
    show_header
    show_service_status
    
    echo -e "${GREEN}┌─ MENÚ PRINCIPAL ────────────────────────────────────────────────┐${NC}"
    echo -e "${GREEN}│${NC}                                                                ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}1.${NC} 🔧 ${CYAN}SETUP${NC}    - Instalación completa desde cero       ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}2.${NC} 🚀 ${CYAN}START${NC}    - Iniciar todos los servicios           ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}3.${NC} 🛑 ${CYAN}STOP${NC}     - Parar servicios y simuladores        ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}4.${NC} 🔄 ${CYAN}REBUILD${NC}  - Reconstruir imágenes Docker           ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}                                                                ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}5.${NC} 📊 ${YELLOW}STATUS${NC}   - Ver estado detallado                  ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}6.${NC} 📋 ${YELLOW}LOGS${NC}     - Ver logs de servicios                 ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}7.${NC} 🌐 ${YELLOW}URLS${NC}     - Mostrar URLs de acceso                ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}8.${NC} � ${YELLOW}OPEN${NC}     - Abrir aplicación en navegador        ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}9.${NC} �📖 ${YELLOW}DOCS${NC}     - Ver documentación                     ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}                                                                ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}  ${WHITE}0.${NC} 🚪 ${RED}SALIR${NC}    - Salir del programa                     ${GREEN}│${NC}"
    echo -e "${GREEN}│${NC}                                                                ${GREEN}│${NC}"
    echo -e "${GREEN}└─────────────────────────────────────────────────────────────────┘${NC}"
    echo ""
    echo -e "${WHITE}Selecciona una opción [0-9]:${NC} "
}

# Setup menu
show_setup_menu() {
    clear_screen
    show_header
    
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${WHITE}                         🔧 SETUP                              ${CYAN}║${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${YELLOW}⚠️  IMPORTANTE: Setup limpiará todos los contenedores existentes${NC}"
    echo -e "${YELLOW}   y recreará todo desde cero.${NC}"
    echo ""
    echo -e "${WHITE}¿Qué incluye el setup completo?${NC}"
    echo -e "  ✅ Verificar dependencias (Docker, Node.js)"
    echo -e "  🧹 Limpiar contenedores e imágenes anteriores"
    echo -e "  📁 Crear archivo .env si no existe"
    echo -e "  🔨 Construir todas las imágenes sin cache"
    echo -e "  🚀 Iniciar todos los servicios"
    echo -e "  🌱 Ejecutar seed de la base de datos"
    echo ""
    echo -e "${GREEN}Tiempo estimado: 3-5 minutos${NC}"
    echo ""
    echo -e "${WHITE}¿Deseas continuar?${NC}"
    echo -e "  ${GREEN}1.${NC} ✅ Sí, ejecutar setup completo"
    echo -e "  ${RED}2.${NC} ❌ No, volver al menú principal"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-2]:${NC} "
}

# Stop menu
show_stop_menu() {
    clear_screen
    show_header
    
    echo -e "${RED}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${RED}║${WHITE}                         🛑 STOP                               ${RED}║${NC}"
    echo -e "${RED}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${WHITE}Opciones para parar servicios:${NC}"
    echo ""
    echo -e "  ${GREEN}1.${NC} 🛑 ${CYAN}Parada normal${NC}"
    echo -e "     • Para servicios principales"
    echo -e "     • Elimina TODOS los simuladores dinámicos"
    echo -e "     • Conserva datos de la base de datos"
    echo ""
    echo -e "  ${YELLOW}2.${NC} ⚡ ${CYAN}Parada forzada${NC}"
    echo -e "     • Mata procesos inmediatamente (kill)"
    echo -e "     • Útil si hay servicios colgados"
    echo -e "     • Conserva datos de la base de datos"
    echo ""
    echo -e "  ${RED}3.${NC} 🧹 ${CYAN}Parada completa + limpieza${NC}"
    echo -e "     • Para todos los servicios"
    echo -e "     • ${RED}ELIMINA TODOS LOS DATOS${NC} (volúmenes)"
    echo -e "     • ⚠️  ${YELLOW}¡CUIDADO: Pérdida de datos permanente!${NC}"
    echo ""
    echo -e "  ${WHITE}4.${NC} 🔙 Volver al menú principal"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-4]:${NC} "
}

# Rebuild menu
show_rebuild_menu() {
    clear_screen
    show_header
    
    echo -e "${MAGENTA}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${MAGENTA}║${WHITE}                        🔄 REBUILD                            ${MAGENTA}║${NC}"
    echo -e "${MAGENTA}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${WHITE}¿Qué componente deseas reconstruir?${NC}"
    echo ""
    echo -e "  ${GREEN}1.${NC} 🌐 ${CYAN}Solo Frontend${NC}"
    echo -e "     • Reconstruye imagen React/Vite"
    echo -e "     • Útil tras cambios en UI"
    echo -e "     • Tiempo: ~1 minuto"
    echo ""
    echo -e "  ${GREEN}2.${NC} 🔧 ${CYAN}Solo Backend${NC}"
    echo -e "     • Reconstruye imagen NestJS"
    echo -e "     • Útil tras cambios en API"
    echo -e "     • Tiempo: ~2 minutos"
    echo ""
    echo -e "  ${GREEN}3.${NC} 🔧 ${CYAN}Backend + Seed${NC}"
    echo -e "     • Backend + ejecutar datos de prueba"
    echo -e "     • Recomendado tras cambios en DB"
    echo -e "     • Tiempo: ~3 minutos"
    echo ""
    echo -e "  ${GREEN}4.${NC} 🤖 ${CYAN}Solo Simulador IoT${NC}"
    echo -e "     • Reconstruye imagen del simulador"
    echo -e "     • Tiempo: ~30 segundos"
    echo ""
    echo -e "  ${GREEN}5.${NC} 🔄 ${CYAN}Todo (Frontend + Backend + Simulador)${NC}"
    echo -e "     • Reconstrucción completa"
    echo -e "     • Garantiza última versión"
    echo -e "     • Tiempo: ~4 minutos"
    echo ""
    echo -e "  ${GREEN}6.${NC} 🔄 ${CYAN}Todo + Seed${NC}"
    echo -e "     • Reconstrucción completa + datos"
    echo -e "     • Opción más segura"
    echo -e "     • Tiempo: ~5 minutos"
    echo ""
    echo -e "  ${WHITE}7.${NC} 🔙 Volver al menú principal"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-7]:${NC} "
}

# Logs menu
show_logs_menu() {
    clear_screen
    show_header
    
    echo -e "${YELLOW}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║${WHITE}                         📋 LOGS                              ${YELLOW}║${NC}"
    echo -e "${YELLOW}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${WHITE}¿De qué servicio quieres ver los logs?${NC}"
    echo ""
    echo -e "  ${GREEN}1.${NC} 🔧 ${CYAN}Backend${NC} (iot_backend)"
    echo -e "     • API, errores, requests"
    echo ""
    echo -e "  ${GREEN}2.${NC} 🌐 ${CYAN}Frontend${NC} (iot_frontend)"
    echo -e "     • Nginx, routing"
    echo ""
    echo -e "  ${GREEN}3.${NC} 🗄️  ${CYAN}PostgreSQL${NC} (postgres_db)"
    echo -e "     • Base de datos, conexiones"
    echo ""
    echo -e "  ${GREEN}4.${NC} 📡 ${CYAN}MQTT Broker${NC} (mosquitto_broker)"
    echo -e "     • Mensajes MQTT, conexiones IoT"
    echo ""
    echo -e "  ${GREEN}5.${NC} � ${CYAN}Todos los logs${NC}"
    echo -e "     • Muestra logs de todos los servicios"
    echo ""
    echo -e "  ${WHITE}6.${NC} 🔙 Volver al menú principal"
    echo ""
    echo -e "${BLUE}💡 Los logs se mostrarán en tiempo real (Ctrl+C para salir)${NC}"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-6]:${NC} "
}

# Show detailed status
show_detailed_status() {
    clear_screen
    show_header
    
    echo -e "${BLUE}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║${WHITE}                       📊 ESTADO DETALLADO                    ${BLUE}║${NC}"
    echo -e "${BLUE}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    # Container status table
    echo -e "${CYAN}🐳 Contenedores:${NC}"
    if $DOCKER_CMD ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker" 2>/dev/null | grep -q .; then
        $DOCKER_CMD ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker"
    else
        echo -e "${RED}No hay servicios principales ejecutándose${NC}"
    fi
    
    echo ""
    
    # Simulators
    echo -e "${CYAN}🤖 Simuladores dinámicos:${NC}"
    simulators=$($DOCKER_CMD ps --format "{{.Names}}" | grep "^simulator-" 2>/dev/null || true)
    if [ -n "$simulators" ]; then
        echo "$simulators" | while read -r sim; do
            if [ -n "$sim" ]; then
                echo -e "  • $sim"
            fi
        done
    else
        echo -e "${GREEN}No hay simuladores ejecutándose${NC}"
    fi
    
    echo ""
    
    # Images
    echo -e "${CYAN}🖼️  Imágenes del proyecto:${NC}"
    $DOCKER_CMD images --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}" --filter "reference=reservas-iot-*" --filter "reference=iot-*" 2>/dev/null || echo -e "${RED}No hay imágenes del proyecto${NC}"
    
    echo ""
    
    # URLs
    echo -e "${CYAN}🌐 URLs de acceso:${NC}"
    echo -e "  • Frontend:      ${GREEN}http://localhost:80${NC}"
    echo -e "  • Backend API:   ${GREEN}http://localhost:3000${NC}"
    echo -e "  • Swagger:       ${GREEN}http://localhost:3000/api-docs${NC}"
    echo -e "  • PostgreSQL:    ${GREEN}localhost:5432${NC}"
    echo -e "  • MQTT Broker:   ${GREEN}localhost:1883${NC}"
    echo -e "  • MQTT WS:       ${GREEN}ws://localhost:9001${NC}"
    
    echo ""
    echo -e "${WHITE}Presiona ENTER para volver al menú principal...${NC}"
    read
}

# Show URLs
show_urls() {
    clear_screen
    show_header
    
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${WHITE}                        🌐 URLS DE ACCESO                     ${CYAN}║${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    # Check if services are running
    frontend_running=$($DOCKER_CMD ps -q --filter "name=^iot_frontend$" | grep -q . && echo "✅" || echo "❌")
    backend_running=$($DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q . && echo "✅" || echo "❌")
    db_running=$($DOCKER_CMD ps -q --filter "name=^postgres_db$" | grep -q . && echo "✅" || echo "❌")
    mqtt_running=$($DOCKER_CMD ps -q --filter "name=^mosquitto_broker$" | grep -q . && echo "✅" || echo "❌")
    
    echo -e "${WHITE}📱 Interfaz de Usuario:${NC}"
    echo -e "  $frontend_running ${CYAN}Frontend React:${NC}    ${GREEN}http://localhost:80${NC}"
    echo ""
    
    echo -e "${WHITE}🔧 API y Desarrollo:${NC}"
    echo -e "  $backend_running ${CYAN}Backend API:${NC}       ${GREEN}http://localhost:3000${NC}"
    echo -e "  $backend_running ${CYAN}Swagger/OpenAPI:${NC}   ${GREEN}http://localhost:3000/api-docs${NC}"
    echo -e "  $backend_running ${CYAN}Health Check:${NC}      ${GREEN}http://localhost:3000/health${NC}"
    echo ""
    
    echo -e "${WHITE}🗄️  Base de Datos:${NC}"
    echo -e "  $db_running ${CYAN}PostgreSQL:${NC}        ${GREEN}localhost:5432${NC}"
    echo -e "    └── Host: localhost, Puerto: 5432"
    echo -e "    └── Usuario: postgres, Base: reservas_iot"
    echo ""
    
    echo -e "${WHITE}📡 IoT y Mensajería:${NC}"
    echo -e "  $mqtt_running ${CYAN}MQTT Broker:${NC}       ${GREEN}localhost:1883${NC}"
    echo -e "  $mqtt_running ${CYAN}MQTT WebSocket:${NC}    ${GREEN}ws://localhost:9001${NC}"
    echo ""
    
    echo -e "${WHITE}🛠️  Comandos útiles:${NC}"
    echo -e "  ${CYAN}Conectar a DB:${NC}     $DOCKER_CMD exec -it postgres_db psql -U postgres -d reservas_iot"
    echo -e "  ${CYAN}Test MQTT:${NC}        mosquitto_pub -h localhost -p 1883 -t test -m 'hello'"
    echo -e "  ${CYAN}Ver logs:${NC}         $DOCKER_CMD logs -f iot_backend"
    echo ""
    
    if [[ "$frontend_running" == "❌" || "$backend_running" == "❌" ]]; then
        echo -e "${YELLOW}⚠️  Algunos servicios no están ejecutándose.${NC}"
        echo -e "${YELLOW}   Usa la opción 'START' del menú para iniciarlos.${NC}"
        echo ""
    fi
    
    echo -e "${WHITE}Presiona ENTER para volver al menú principal...${NC}"
    read
}

# Open URLs automatically
show_open_menu() {
    clear_screen
    show_header
    
    echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${WHITE}                    🚀 ABRIR EN NAVEGADOR                     ${CYAN}║${NC}"
    echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    # Check if services are running
    frontend_running=$($DOCKER_CMD ps -q --filter "name=^iot_frontend$" | grep -q . && echo "✅" || echo "❌")
    backend_running=$($DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q . && echo "✅" || echo "❌")
    
    echo -e "${WHITE}¿Qué aplicación deseas abrir?${NC}"
    echo ""
    
    if [[ "$frontend_running" == "✅" ]]; then
        echo -e "  ${GREEN}1.${NC} 🌐 ${CYAN}Frontend${NC} - Aplicación principal"
        echo -e "     ${GREEN}http://localhost:80${NC}"
    else
        echo -e "  ${RED}1.${NC} 🌐 ${CYAN}Frontend${NC} - ${RED}No disponible (servicio parado)${NC}"
    fi
    echo ""
    
    if [[ "$backend_running" == "✅" ]]; then
        echo -e "  ${GREEN}2.${NC} 📋 ${CYAN}Swagger API${NC} - Documentación interactiva"
        echo -e "     ${GREEN}http://localhost:3000/api-docs${NC}"
        echo ""
        echo -e "  ${GREEN}3.${NC} 🔍 ${CYAN}Health Check${NC} - Estado del sistema"
        echo -e "     ${GREEN}http://localhost:3000/health${NC}"
    else
        echo -e "  ${RED}2.${NC} 📋 ${CYAN}Swagger API${NC} - ${RED}No disponible (servicio parado)${NC}"
        echo ""
        echo -e "  ${RED}3.${NC} 🔍 ${CYAN}Health Check${NC} - ${RED}No disponible (servicio parado)${NC}"
    fi
    echo ""
    
    echo -e "  ${GREEN}4.${NC} 🌍 ${CYAN}Abrir todas las URLs${NC} - Frontend + Swagger"
    echo ""
    echo -e "  ${WHITE}5.${NC} 🔙 Volver al menú principal"
    echo ""
    
    if [[ "$frontend_running" == "❌" && "$backend_running" == "❌" ]]; then
        echo -e "${YELLOW}⚠️  Los servicios no están ejecutándose.${NC}"
        echo -e "${YELLOW}   Usa la opción 'START' del menú principal para iniciarlos.${NC}"
        echo ""
    fi
    
    echo -e "${BLUE}💡 Sistema operativo detectado: $OS${NC}"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-5]:${NC} "
}

# Execute URL opening
execute_open_url() {
    local choice=$1
    
    case $choice in
        1)
            if $DOCKER_CMD ps -q --filter "name=^iot_frontend$" | grep -q .; then
                echo -e "${GREEN}🚀 Abriendo Frontend...${NC}"
                open_url "http://localhost:80"
                echo -e "${GREEN}✅ Frontend abierto en el navegador${NC}"
            else
                echo -e "${RED}❌ Frontend no está ejecutándose${NC}"
            fi
            ;;
        2)
            if $DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q .; then
                echo -e "${GREEN}🚀 Abriendo Swagger API...${NC}"
                open_url "http://localhost:3000/api-docs"
                echo -e "${GREEN}✅ Swagger API abierto en el navegador${NC}"
            else
                echo -e "${RED}❌ Backend no está ejecutándose${NC}"
            fi
            ;;
        3)
            if $DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q .; then
                echo -e "${GREEN}🚀 Abriendo Health Check...${NC}"
                open_url "http://localhost:3000/health"
                echo -e "${GREEN}✅ Health Check abierto en el navegador${NC}"
            else
                echo -e "${RED}❌ Backend no está ejecutándose${NC}"
            fi
            ;;
        4)
            echo -e "${GREEN}🚀 Abriendo todas las URLs...${NC}"
            if $DOCKER_CMD ps -q --filter "name=^iot_frontend$" | grep -q .; then
                open_url "http://localhost:80"
                echo -e "${GREEN}✅ Frontend abierto${NC}"
            else
                echo -e "${RED}❌ Frontend no disponible${NC}"
            fi
            
            if $DOCKER_CMD ps -q --filter "name=^iot_backend$" | grep -q .; then
                sleep 1
                open_url "http://localhost:3000/api-docs"
                echo -e "${GREEN}✅ Swagger API abierto${NC}"
            else
                echo -e "${RED}❌ Backend no disponible${NC}"
            fi
            ;;
        5)
            return
            ;;
        *)
            echo -e "${RED}Opción inválida${NC}"
            return
            ;;
    esac
    
    echo ""
    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
    read
}

# Show documentation
show_documentation() {
    clear_screen
    show_header
    
    echo -e "${MAGENTA}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${MAGENTA}║${WHITE}                      📖 DOCUMENTACIÓN                        ${MAGENTA}║${NC}"
    echo -e "${MAGENTA}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    echo -e "${WHITE}📚 Documentación disponible:${NC}"
    echo ""
    
    echo -e "${CYAN}🔧 Scripts de gestión:${NC}"
    echo -e "  📄 scripts/README.md       - Documentación completa de scripts"
    echo -e "  📄 LUGARES_ADVANCED_API.md - API avanzada de lugares"
    echo -e "  📄 TYPES_AUDIT_REPORT.md  - Reporte de auditoría de tipos"
    echo ""
    
    echo -e "${CYAN}🏗️  Arquitectura:${NC}"
    echo -e "  📄 backend/IOT_ARCHITECTURE.md     - Arquitectura IoT"
    echo -e "  📄 backend/HEXAGONAL_ARCHITECTURE.md - Arquitectura hexagonal"
    echo -e "  📄 backend/INFORME_FINAL.md        - Informe final del proyecto"
    echo ""
    
    echo -e "${CYAN}🔒 Seguridad y Testing:${NC}"
    echo -e "  📄 backend/API_SECURITY.md   - Seguridad de la API"
    echo -e "  📄 backend/TESTING.md        - Guías de testing"
    echo ""
    
    echo -e "${CYAN}🎨 Frontend:${NC}"
    echo -e "  📄 frontend/IMPLEMENTATION_SUMMARY.md  - Resumen de implementación"
    echo -e "  📄 frontend/PERFORMANCE_OPTIMIZATIONS.md - Optimizaciones"
    echo -e "  📄 frontend/REUSABILITY_ANALYSIS.md    - Análisis de reutilización"
    echo ""
    
    echo -e "${CYAN}🌱 Base de Datos:${NC}"
    echo -e "  📄 backend/src/shared/database/seeds/README.md - Documentación del seed"
    echo ""
    
    echo -e "${WHITE}Opciones:${NC}"
    echo -e "  ${GREEN}1.${NC} 📖 Ver README principal del proyecto"
    echo -e "  ${GREEN}2.${NC} 📋 Ver documentación de scripts (scripts/README.md)"
    echo -e "  ${GREEN}3.${NC} 🌱 Ver documentación de seed de datos"
    echo -e "  ${GREEN}4.${NC} 🏗️  Ver arquitectura IoT"
    echo -e "  ${WHITE}5.${NC} 🔙 Volver al menú principal"
    echo ""
    echo -e "${WHITE}Selecciona una opción [1-5]:${NC} "
}

# Execute logs
execute_logs() {
    local service=$1
    echo -e "${BLUE}📋 Mostrando logs de $service...${NC}"
    echo -e "${BLUE}═══════════════════════════════════${NC}"
    echo -e "${YELLOW}💡 Presiona Ctrl+C para salir de los logs${NC}"
    echo ""
    sleep 2
    
    case $service in
        backend)
            $DOCKER_CMD logs -f iot_backend
            ;;
        frontend)
            $DOCKER_CMD logs -f iot_frontend
            ;;
        db|database)
            $DOCKER_CMD logs -f postgres_db
            ;;
        mqtt)
            $DOCKER_CMD logs -f mosquitto_broker
            ;;
        all)
            echo -e "${GREEN}Logs de todos los servicios (últimas 20 líneas):${NC}"
            echo -e "${CYAN}=== BACKEND ===${NC}"
            $DOCKER_CMD logs --tail 20 iot_backend 2>/dev/null || echo "Backend no disponible"
            echo -e "${CYAN}=== FRONTEND ===${NC}"
            $DOCKER_CMD logs --tail 20 iot_frontend 2>/dev/null || echo "Frontend no disponible"
            echo -e "${CYAN}=== DATABASE ===${NC}"
            $DOCKER_CMD logs --tail 20 postgres_db 2>/dev/null || echo "Database no disponible"
            echo -e "${CYAN}=== MQTT ===${NC}"
            $DOCKER_CMD logs --tail 20 mosquitto_broker 2>/dev/null || echo "MQTT no disponible"
            ;;
    esac
}

# Execute with progress
execute_with_progress() {
    local script_path=$1
    local action_name=$2
    shift 2
    
    echo -e "${BLUE}🚀 Ejecutando $action_name...${NC}"
    echo -e "${BLUE}═══════════════════════════════════${NC}"
    echo ""
    
    # Execute the script
    "$script_path" "$@"
    
    local exit_code=$?
    echo ""
    
    if [ $exit_code -eq 0 ]; then
        echo -e "${GREEN}✅ $action_name completado exitosamente${NC}"
    else
        echo -e "${RED}❌ Error durante $action_name (código: $exit_code)${NC}"
    fi
    
    echo ""
    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
    read
}

# Handle menu choice
handle_main_menu() {
    local choice=$1
    
    case $choice in
        1)
            show_setup_menu
            read -n1 setup_choice
            case $setup_choice in
                1)
                    execute_with_progress "$SCRIPT_DIR/scripts/setup.sh" "SETUP COMPLETO"
                    ;;
                2)
                    return
                    ;;
                *)
                    echo -e "${RED}Opción inválida${NC}"
                    sleep 1
                    ;;
            esac
            ;;
        2)
            execute_with_progress "$SCRIPT_DIR/scripts/start.sh" "INICIO DE SERVICIOS"
            ;;
        3)
            show_stop_menu
            read -n1 stop_choice
            case $stop_choice in
                1)
                    execute_with_progress "$SCRIPT_DIR/scripts/stop.sh" "PARADA NORMAL"
                    ;;
                2)
                    execute_with_progress "$SCRIPT_DIR/scripts/stop.sh" "PARADA FORZADA" --force
                    ;;
                3)
                    execute_with_progress "$SCRIPT_DIR/scripts/stop.sh" "PARADA COMPLETA + LIMPIEZA" --clean
                    ;;
                4)
                    return
                    ;;
                *)
                    echo -e "${RED}Opción inválida${NC}"
                    sleep 1
                    ;;
            esac
            ;;
        4)
            show_rebuild_menu
            read -n1 rebuild_choice
            case $rebuild_choice in
                1)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD FRONTEND" --frontend
                    ;;
                2)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD BACKEND" --backend
                    ;;
                3)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD BACKEND + SEED" --backend --seed
                    ;;
                4)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD SIMULADOR" --simulator
                    ;;
                5)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD COMPLETO" --all
                    ;;
                6)
                    execute_with_progress "$SCRIPT_DIR/scripts/rebuild.sh" "REBUILD COMPLETO + SEED" --all --seed
                    ;;
                7)
                    return
                    ;;
                *)
                    echo -e "${RED}Opción inválida${NC}"
                    sleep 1
                    ;;
            esac
            ;;
        5)
            show_detailed_status
            ;;
        6)
            show_logs_menu
            read -n1 logs_choice
            case $logs_choice in
                1)
                    execute_logs "backend"
                    ;;
                2)
                    execute_logs "frontend"
                    ;;
                3)
                    execute_logs "db"
                    ;;
                4)
                    execute_logs "mqtt"
                    ;;
                5)
                    execute_logs "all"
                    ;;
                6)
                    return
                    ;;
                *)
                    echo -e "${RED}Opción inválida${NC}"
                    sleep 1
                    ;;
            esac
            ;;
        7)
            show_urls
            ;;
        8)
            show_open_menu
            read -n1 open_choice
            execute_open_url "$open_choice"
            ;;
        9)
            show_documentation
            read -n1 docs_choice
            case $docs_choice in
                1)
                    clear_screen
                    echo -e "${BLUE}📖 README Principal:${NC}"
                    echo -e "${BLUE}═══════════════════${NC}"
                    if [ -f "$SCRIPT_DIR/README.md" ]; then
                        cat "$SCRIPT_DIR/README.md" | head -50
                        echo ""
                        echo -e "${YELLOW}... (mostrando primeras 50 líneas)${NC}"
                    else
                        echo -e "${RED}README.md no encontrado${NC}"
                    fi
                    echo ""
                    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
                    read
                    ;;
                2)
                    clear_screen
                    echo -e "${BLUE}📋 Documentación de Scripts:${NC}"
                    echo -e "${BLUE}════════════════════════════${NC}"
                    if [ -f "$SCRIPT_DIR/scripts/README.md" ]; then
                        cat "$SCRIPT_DIR/scripts/README.md" | head -50
                        echo ""
                        echo -e "${YELLOW}... (mostrando primeras 50 líneas)${NC}"
                    else
                        echo -e "${RED}scripts/README.md no encontrado${NC}"
                    fi
                    echo ""
                    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
                    read
                    ;;
                3)
                    clear_screen
                    echo -e "${BLUE}🌱 Documentación de Seed:${NC}"
                    echo -e "${BLUE}═════════════════════════${NC}"
                    if [ -f "$SCRIPT_DIR/backend/src/shared/database/seeds/README.md" ]; then
                        cat "$SCRIPT_DIR/backend/src/shared/database/seeds/README.md" | head -50
                        echo ""
                        echo -e "${YELLOW}... (mostrando primeras 50 líneas)${NC}"
                    else
                        echo -e "${RED}Seed README.md no encontrado${NC}"
                    fi
                    echo ""
                    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
                    read
                    ;;
                4)
                    clear_screen
                    echo -e "${BLUE}🏗️  Arquitectura IoT:${NC}"
                    echo -e "${BLUE}═══════════════════${NC}"
                    if [ -f "$SCRIPT_DIR/backend/IOT_ARCHITECTURE.md" ]; then
                        cat "$SCRIPT_DIR/backend/IOT_ARCHITECTURE.md" | head -50
                        echo ""
                        echo -e "${YELLOW}... (mostrando primeras 50 líneas)${NC}"
                    else
                        echo -e "${RED}IOT_ARCHITECTURE.md no encontrado${NC}"
                    fi
                    echo ""
                    echo -e "${WHITE}Presiona ENTER para continuar...${NC}"
                    read
                    ;;
                5)
                    return
                    ;;
                *)
                    echo -e "${RED}Opción inválida${NC}"
                    sleep 1
                    ;;
            esac
            ;;
        0)
            clear_screen
            echo -e "${GREEN}👋 ¡Gracias por usar Reservas IoT Manager!${NC}"
            echo -e "${BLUE}═══════════════════════════════════════${NC}"
            echo ""
            exit 0
            ;;
        *)
            echo -e "${RED}Opción inválida. Por favor selecciona 0-9.${NC}"
            sleep 1
            ;;
    esac
}

# Main interactive loop
main_interactive() {
    # Verificar dependencias al iniciar
    if ! check_dependencies; then
        echo -e "${RED}💥 No se pueden ejecutar las funciones sin las dependencias requeridas.${NC}"
        echo -e "${YELLOW}📖 Por favor, instala las dependencias y vuelve a intentar.${NC}"
        exit 1
    fi
    
    # Check for command line arguments for backward compatibility
    if [ $# -gt 0 ]; then
        # Non-interactive mode for backward compatibility
        case $1 in
            setup)
                exec "$SCRIPT_DIR/scripts/setup.sh"
                ;;
            start)
                exec "$SCRIPT_DIR/scripts/start.sh"
                ;;
            stop)
                shift
                exec "$SCRIPT_DIR/scripts/stop.sh" "$@"
                ;;
            rebuild)
                shift
                exec "$SCRIPT_DIR/scripts/rebuild.sh" "$@"
                ;;
            status|st)
                show_detailed_status
                exit 0
                ;;
            logs|log)
                shift
                if [ -n "$1" ]; then
                    execute_logs "$1"
                else
                    echo -e "${RED}Especifica un servicio: backend, frontend, db, mqtt${NC}"
                    exit 1
                fi
                ;;
            urls|url)
                show_urls
                exit 0
                ;;
            open)
                shift
                if [ -n "$1" ]; then
                    case "$1" in
                        frontend|1) execute_open_url 1 ;;
                        swagger|api|2) execute_open_url 2 ;;
                        health|3) execute_open_url 3 ;;
                        all|4) execute_open_url 4 ;;
                        *) echo -e "${RED}Opción no válida. Usa: frontend, swagger, health, all${NC}" ;;
                    esac
                else
                    execute_open_url 4  # Abrir todas por defecto
                fi
                exit 0
                ;;
            help|-h|--help)
                show_non_interactive_help
                exit 0
                ;;
            *)
                echo -e "${RED}Comando no reconocido: $1${NC}"
                echo ""
                show_non_interactive_help
                exit 1
                ;;
        esac
    fi
    
    # Interactive mode
    while true; do
        show_main_menu
        read -n1 choice
        echo
        handle_main_menu "$choice"
    done
}

# Non-interactive help for backward compatibility
show_non_interactive_help() {
    echo -e "${BLUE}🚀 Reservas IoT - Gestión del Proyecto${NC}"
    echo -e "${BLUE}====================================${NC}"
    echo ""
    echo "Uso: ./manage.sh [comando] [opciones]"
    echo ""
    echo -e "${GREEN}Sin argumentos:${NC}    Modo interactivo (recomendado)"
    echo ""
    echo -e "${GREEN}Comandos disponibles:${NC}"
    echo "  setup           Instalación completa desde cero"
    echo "  start           Iniciar todos los servicios"
    echo "  stop [--clean]  Parar servicios (--clean elimina datos)"
    echo "  rebuild [opts]  Reconstruir imágenes"
    echo "  status          Mostrar estado de contenedores"
    echo "  logs <servicio> Mostrar logs (backend/frontend/db/mqtt)"
    echo "  urls            Mostrar URLs de acceso"
    echo "  open [app]      Abrir en navegador (frontend/swagger/health/all)"
    echo ""
    echo -e "${GREEN}Ejemplos:${NC}"
    echo "  ./manage.sh                      # Modo interactivo"
    echo "  ./manage.sh setup                # Setup rápido"
    echo "  ./manage.sh rebuild --frontend   # Rebuild específico"
    echo "  ./manage.sh logs backend         # Ver logs"
    echo "  ./manage.sh open frontend        # Abrir frontend"
    echo "  ./manage.sh open all             # Abrir todas las URLs"
    echo ""
    echo -e "${YELLOW}💡 Sistema detectado: $OS${NC}"
    echo -e "${YELLOW}💡 Recomendación: Ejecuta sin argumentos para el modo interactivo${NC}"
}

# Check if running in interactive terminal
if [ -t 0 ] && [ -t 1 ] && [ $# -eq 0 ]; then
    # Interactive mode
    main_interactive "$@"
else
    # Non-interactive mode or with arguments
    main_interactive "$@"
fi
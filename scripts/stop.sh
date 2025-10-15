#!/bin/bash

# 🛑 Stop Script - Reservas IoT
# Para todos los servicios del proyecto, incluyendo simuladores dinámicos

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🛑 Reservas IoT - Stop Services${NC}"
echo -e "${BLUE}===============================${NC}"
echo ""

# Function to print status
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Parse command line arguments
CLEAN_VOLUMES=false
FORCE_REMOVE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --clean)
            CLEAN_VOLUMES=true
            shift
            ;;
        --force)
            FORCE_REMOVE=true
            shift
            ;;
        -h|--help)
            echo "Uso: $0 [opciones]"
            echo ""
            echo "Opciones:"
            echo "  --clean    Eliminar también los volúmenes de datos"
            echo "  --force    Forzar eliminación de contenedores"
            echo "  -h, --help Mostrar esta ayuda"
            echo ""
            echo "Ejemplos:"
            echo "  $0                 # Parar servicios conservando datos"
            echo "  $0 --clean        # Parar servicios y eliminar volúmenes"
            echo "  $0 --force        # Forzar parada de contenedores"
            exit 0
            ;;
        *)
            print_error "Opción desconocida: $1"
            exit 1
            ;;
    esac
done

# Stop main services first
echo -e "${BLUE}🛑 Parando servicios principales...${NC}"

main_containers=("iot_frontend" "iot_backend" "postgres_db" "mosquitto_broker")

for container in "${main_containers[@]}"; do
    if docker ps -q --filter "name=^${container}$" | grep -q .; then
        print_info "Parando $container..."
        if [ "$FORCE_REMOVE" = true ]; then
            docker kill "$container" 2>/dev/null || true
        else
            docker stop "$container" 2>/dev/null || true
        fi
        print_status "$container parado"
    else
        print_info "$container no está ejecutándose"
    fi
done

# Find and stop dynamic simulators
echo ""
echo -e "${BLUE}🤖 Buscando simuladores dinámicos...${NC}"

# Get all simulator containers (those that match the simulator pattern)
simulator_containers=$(docker ps -a --format "{{.Names}}" | grep -E "^simulator-.*" | head -20 || true)

if [ -n "$simulator_containers" ]; then
    print_info "Encontrados $(echo "$simulator_containers" | wc -l) simuladores"
    echo "$simulator_containers" | while read -r container; do
        if [ -n "$container" ]; then
            print_info "Parando simulador: $container"
            if [ "$FORCE_REMOVE" = true ]; then
                docker kill "$container" 2>/dev/null || true
            else
                docker stop "$container" 2>/dev/null || true
            fi
            docker rm "$container" 2>/dev/null || true
            print_status "Simulador $container eliminado"
        fi
    done
else
    print_info "No se encontraron simuladores dinámicos"
fi

# Stop any other containers from the project network
echo ""
echo -e "${BLUE}🌐 Verificando red del proyecto...${NC}"

# Get containers in the project network
network_containers=$(docker network inspect reservas-iot_default --format "{{range .Containers}}{{.Name}} {{end}}" 2>/dev/null || true)

if [ -n "$network_containers" ]; then
    for container in $network_containers; do
        if docker ps -q --filter "name=^${container}$" | grep -q .; then
            print_info "Parando contenedor de la red: $container"
            if [ "$FORCE_REMOVE" = true ]; then
                docker kill "$container" 2>/dev/null || true
            else
                docker stop "$container" 2>/dev/null || true
            fi
        fi
    done
fi

# Remove containers if they exist
echo ""
echo -e "${BLUE}🗑️ Eliminando contenedores...${NC}"

all_containers=("${main_containers[@]}")
if [ -n "$simulator_containers" ]; then
    while read -r container; do
        [ -n "$container" ] && all_containers+=("$container")
    done <<< "$simulator_containers"
fi

for container in "${main_containers[@]}"; do
    if docker ps -aq --filter "name=^${container}$" | grep -q .; then
        print_info "Eliminando contenedor: $container"
        docker rm "$container" 2>/dev/null || true
        print_status "Contenedor $container eliminado"
    fi
done

# Clean volumes if requested
if [ "$CLEAN_VOLUMES" = true ]; then
    echo ""
    echo -e "${BLUE}🧹 Limpiando volúmenes...${NC}"
    
    print_warning "¡ADVERTENCIA! Esto eliminará TODOS los datos de la base de datos"
    read -p "¿Estás seguro? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "Eliminando volúmenes del proyecto..."
        docker volume rm pg_data 2>/dev/null && print_status "Volumen pg_data eliminado" || print_info "Volumen pg_data no existe"
        
        print_info "Limpiando volúmenes no utilizados..."
        docker volume prune -f
        print_status "Volúmenes limpiados"
    else
        print_info "Conservando volúmenes de datos"
    fi
fi

# Clean unused networks
echo ""
echo -e "${BLUE}🌐 Limpiando redes no utilizadas...${NC}"
docker network prune -f 2>/dev/null || true
print_status "Redes limpiadas"

# Show final status
echo ""
echo -e "${GREEN}🎉 ¡Servicios parados correctamente!${NC}"
echo -e "${GREEN}====================================${NC}"
echo ""

# Check if any containers are still running
remaining_containers=$(docker ps --format "{{.Names}}" --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker" --filter "name=simulator-" 2>/dev/null || true)

if [ -n "$remaining_containers" ]; then
    print_warning "Algunos contenedores aún están ejecutándose:"
    echo "$remaining_containers"
    echo ""
    echo -e "${BLUE}💡 Para forzar la eliminación:${NC}"
    echo -e "  $0 --force"
else
    print_status "Todos los contenedores del proyecto han sido parados"
fi

echo ""
echo -e "${BLUE}💡 Comandos útiles:${NC}"
echo -e "  🚀 Iniciar todo:     ./scripts/start.sh"
echo -e "  🔄 Setup completo:   ./scripts/setup.sh"
echo -e "  🔧 Rebuild:          ./scripts/rebuild.sh"
echo -e "  📊 Ver contenedores: docker ps -a"

if [ "$CLEAN_VOLUMES" = false ]; then
    echo -e "  🧹 Limpiar datos:    $0 --clean"
fi
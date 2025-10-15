#!/bin/bash

# 🔄 Rebuild Script - Reservas IoT
# Reconstruye imágenes Docker sin cache

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Project directory
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo -e "${BLUE}🔄 Reservas IoT - Rebuild Images${NC}"
echo -e "${BLUE}================================${NC}"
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
REBUILD_BACKEND=false
REBUILD_FRONTEND=false
REBUILD_SIMULATOR=false
REBUILD_ALL=false
RUN_SEED=false

show_help() {
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Opciones:"
    echo "  --backend     Reconstruir solo el backend"
    echo "  --frontend    Reconstruir solo el frontend"
    echo "  --simulator   Reconstruir solo el simulador IoT"
    echo "  --all         Reconstruir todo (por defecto)"
    echo "  --seed        Ejecutar seed después del rebuild del backend"
    echo "  -h, --help    Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0                    # Reconstruir todo"
    echo "  $0 --frontend         # Solo frontend"
    echo "  $0 --backend --seed   # Backend con seed"
    echo "  $0 --all --seed       # Todo con seed"
    exit 0
}

# If no arguments provided, rebuild all
if [ $# -eq 0 ]; then
    REBUILD_ALL=true
fi

while [[ $# -gt 0 ]]; do
    case $1 in
        --backend)
            REBUILD_BACKEND=true
            shift
            ;;
        --frontend)
            REBUILD_FRONTEND=true
            shift
            ;;
        --simulator)
            REBUILD_SIMULATOR=true
            shift
            ;;
        --all)
            REBUILD_ALL=true
            shift
            ;;
        --seed)
            RUN_SEED=true
            shift
            ;;
        -h|--help)
            show_help
            ;;
        *)
            print_error "Opción desconocida: $1"
            show_help
            ;;
    esac
done

cd "$PROJECT_DIR"

# If --all is specified, enable all rebuilds
if [ "$REBUILD_ALL" = true ]; then
    REBUILD_BACKEND=true
    REBUILD_FRONTEND=true
    REBUILD_SIMULATOR=true
fi

echo -e "${BLUE}📋 Plan de reconstrucción:${NC}"
[ "$REBUILD_BACKEND" = true ] && echo -e "  🔧 Backend: ✓"
[ "$REBUILD_FRONTEND" = true ] && echo -e "  🌐 Frontend: ✓"
[ "$REBUILD_SIMULATOR" = true ] && echo -e "  🤖 Simulador: ✓"
[ "$RUN_SEED" = true ] && echo -e "  🌱 Seed: ✓"
echo ""

# Function to stop and remove container
stop_and_remove_container() {
    local container_name=$1
    if docker ps -q --filter "name=^${container_name}$" | grep -q .; then
        print_info "Parando $container_name..."
        docker stop "$container_name"
    fi
    if docker ps -aq --filter "name=^${container_name}$" | grep -q .; then
        print_info "Eliminando contenedor $container_name..."
        docker rm "$container_name"
    fi
}

# Function to remove image
remove_image() {
    local image_name=$1
    if docker images -q "$image_name" | grep -q .; then
        print_info "Eliminando imagen $image_name..."
        docker rmi "$image_name"
    fi
}

# Rebuild Backend
if [ "$REBUILD_BACKEND" = true ]; then
    echo -e "${BLUE}🔧 Reconstruyendo Backend...${NC}"
    
    stop_and_remove_container "iot_backend"
    remove_image "reservas-iot-backend:latest"
    
    print_info "Construyendo nueva imagen del backend..."
    docker build --no-cache -t reservas-iot-backend:latest ./backend
    print_status "Backend reconstruido"
    
    # Restart backend
    print_info "Iniciando nuevo contenedor del backend..."
    
    # Ensure network exists
    docker network create reservas-iot_default 2>/dev/null || true
    
    docker run -d \
        --name iot_backend \
        --network reservas-iot_default \
        -p 3000:3000 \
        -v ./backend:/app \
        -v /app/node_modules \
        -v /var/run/docker.sock:/var/run/docker.sock \
        -e DOCKER_HOST=unix:///var/run/docker.sock \
        --env-file .env \
        reservas-iot-backend:latest
    
    # Wait for backend
    print_info "Esperando que el backend esté listo..."
    timeout=120
    while ! curl -s http://localhost:3000/health >/dev/null 2>&1; do
        sleep 3
        timeout=$((timeout - 3))
        if [ $timeout -le 0 ]; then
            print_error "Timeout esperando el backend"
            print_info "Mostrando logs del backend:"
            docker logs --tail 20 iot_backend
            exit 1
        fi
    done
    print_status "Backend iniciado"
    
    # Run seed if requested
    if [ "$RUN_SEED" = true ]; then
        echo ""
        echo -e "${BLUE}🌱 Ejecutando seed de la base de datos...${NC}"
        print_info "Instalando dependencias..."
        docker exec iot_backend npm install
        print_info "Ejecutando seed..."
        docker exec iot_backend npm run seed
        print_status "Seed completado"
    fi
fi

# Rebuild Frontend
if [ "$REBUILD_FRONTEND" = true ]; then
    echo ""
    echo -e "${BLUE}🌐 Reconstruyendo Frontend...${NC}"
    
    stop_and_remove_container "iot_frontend"
    remove_image "reservas-iot-frontend:latest"
    
    print_info "Construyendo nueva imagen del frontend..."
    docker build --no-cache -t reservas-iot-frontend:latest ./frontend
    print_status "Frontend reconstruido"
    
    # Restart frontend
    print_info "Iniciando nuevo contenedor del frontend..."
    
    # Ensure network exists
    docker network create reservas-iot_default 2>/dev/null || true
    
    docker run -d \
        --name iot_frontend \
        --network reservas-iot_default \
        -p 80:80 \
        -e VITE_API_BASE_URL=http://localhost:3000 \
        -e VITE_MQTT_BROKER_URL=ws://localhost:9001 \
        reservas-iot-frontend:latest
    
    print_status "Frontend iniciado"
fi

# Rebuild Simulator
if [ "$REBUILD_SIMULATOR" = true ]; then
    echo ""
    echo -e "${BLUE}🤖 Reconstruyendo Simulador IoT...${NC}"
    
    # Stop all simulator containers
    simulator_containers=$(docker ps -a --format "{{.Names}}" | grep -E "^simulator-.*" || true)
    if [ -n "$simulator_containers" ]; then
        echo "$simulator_containers" | while read -r container; do
            if [ -n "$container" ]; then
                print_info "Parando simulador: $container"
                docker stop "$container" 2>/dev/null || true
                docker rm "$container" 2>/dev/null || true
            fi
        done
    fi
    
    remove_image "iot-simulator-real:latest"
    
    print_info "Construyendo nueva imagen del simulador..."
    cd iot-simulator
    docker build --no-cache -t iot-simulator-real:latest -f Dockerfile.real .
    cd "$PROJECT_DIR"
    print_status "Simulador reconstruido"
fi

# Show final status
echo ""
echo -e "${GREEN}🎉 ¡Rebuild completado!${NC}"
echo -e "${GREEN}======================${NC}"
echo ""
echo -e "${BLUE}📊 Estado actual:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker"
echo ""
echo -e "${BLUE}🖼️ Imágenes actualizadas:${NC}"
[ "$REBUILD_BACKEND" = true ] && docker images reservas-iot-backend:latest --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}"
[ "$REBUILD_FRONTEND" = true ] && docker images reservas-iot-frontend:latest --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}"
[ "$REBUILD_SIMULATOR" = true ] && docker images iot-simulator-real:latest --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}"
echo ""
echo -e "${BLUE}📋 Servicios disponibles:${NC}"
echo -e "  🌐 Frontend:     http://localhost:80"
echo -e "  🔧 Backend API:  http://localhost:3000"
echo -e "  📊 Swagger:      http://localhost:3000/api"
echo ""
echo -e "${BLUE}💡 Comandos útiles:${NC}"
echo -e "  🚀 Iniciar todo:   ./scripts/start.sh"
echo -e "  🛑 Parar todo:     ./scripts/stop.sh"
echo -e "  📋 Ver logs:       docker logs -f <container_name>"
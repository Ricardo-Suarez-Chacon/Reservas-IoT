#!/bin/bash

# 🚀 Start Script - Reservas IoT
# Inicia todos los servicios del proyecto

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Project directory
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo -e "${BLUE}🚀 Reservas IoT - Start Services${NC}"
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

cd "$PROJECT_DIR"

# Check if images exist
echo -e "${BLUE}📋 Verificando imágenes Docker...${NC}"
if ! docker image inspect reservas-iot-backend:latest >/dev/null 2>&1; then
    print_error "Imagen del backend no encontrada. Ejecuta primero: ./scripts/setup.sh"
    exit 1
fi

if ! docker image inspect reservas-iot-frontend:latest >/dev/null 2>&1; then
    print_error "Imagen del frontend no encontrada. Ejecuta primero: ./scripts/setup.sh"
    exit 1
fi

print_status "Imágenes verificadas"

# Check if containers are already running
echo ""
echo -e "${BLUE}🔍 Verificando estado actual...${NC}"

check_container() {
    local container_name=$1
    if docker ps -q --filter "name=^${container_name}$" | grep -q .; then
        echo -e "${GREEN}✓${NC} $container_name ya está ejecutándose"
        return 0
    elif docker ps -aq --filter "name=^${container_name}$" | grep -q .; then
        echo -e "${YELLOW}⚠${NC} $container_name existe pero está detenido. Iniciando..."
        docker start "$container_name"
        return 1
    else
        return 2
    fi
}

# Start PostgreSQL
echo ""
echo -e "${BLUE}🗄️ Iniciando PostgreSQL...${NC}"
if ! check_container "postgres_db"; then
    local exit_code=$?
    if [ $exit_code -eq 2 ]; then
        print_info "Creando contenedor de PostgreSQL..."
        # Ensure network exists
        docker network create reservas-iot_default 2>/dev/null || true
        docker run -d \
            --name postgres_db \
            --network reservas-iot_default \
            -e POSTGRES_USER=postgres \
            -e POSTGRES_PASSWORD=postgres123 \
            -e POSTGRES_DB=reservas_iot \
            -p 5432:5432 \
            -v pg_data:/var/lib/postgresql/data \
            postgres:16-alpine
    fi
fi

# Start MQTT Broker
echo ""
echo -e "${BLUE}📡 Iniciando MQTT Broker...${NC}"
if ! check_container "mosquitto_broker"; then
    case $? in
        2)
            print_info "Creando contenedor de Mosquitto..."
            docker run -d \
                --name mosquitto_broker \
                --network reservas-iot_default \
                -p 1883:1883 \
                -p 9001:9001 \
                -v ./mosquitto/config:/mosquitto/config \
                -v ./mosquitto/data:/mosquitto/data \
                eclipse-mosquitto:2.0.15 \
                mosquitto -c /mosquitto/config/mosquitto.conf
            ;;
    esac
fi

# Wait for database
print_info "Esperando que PostgreSQL esté listo..."
timeout=60
while ! docker exec postgres_db pg_isready -U postgres >/dev/null 2>&1; do
    sleep 2
    timeout=$((timeout - 2))
    if [ $timeout -le 0 ]; then
        print_error "Timeout esperando PostgreSQL"
        exit 1
    fi
done
print_status "PostgreSQL listo"

# Start Backend
echo ""
echo -e "${BLUE}🔧 Iniciando Backend...${NC}"
if ! check_container "iot_backend"; then
    case $? in
        2)
            print_info "Creando contenedor del backend..."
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
            ;;
    esac
fi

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
print_status "Backend listo"

# Start Frontend
echo ""
echo -e "${BLUE}🌐 Iniciando Frontend...${NC}"
if ! check_container "iot_frontend"; then
    case $? in
        2)
            print_info "Creando contenedor del frontend..."
            docker run -d \
                --name iot_frontend \
                --network reservas-iot_default \
                -p 80:80 \
                -e VITE_API_BASE_URL=http://localhost:3000 \
                -e VITE_MQTT_BROKER_URL=ws://localhost:9001 \
                reservas-iot-frontend:latest
            ;;
    esac
fi

# Final status
echo ""
echo -e "${GREEN}🎉 ¡Todos los servicios iniciados!${NC}"
echo -e "${GREEN}==================================${NC}"
echo ""
echo -e "${BLUE}📋 Servicios disponibles:${NC}"
echo -e "  🌐 Frontend:     http://localhost:80"
echo -e "  🔧 Backend API:  http://localhost:3000"
echo -e "  📊 Swagger:      http://localhost:3000/api"
echo -e "  🗄️  PostgreSQL:   localhost:5432"
echo -e "  📡 MQTT Broker:  localhost:1883"
echo -e "  🌐 MQTT WebSocket: ws://localhost:9001"
echo ""
echo -e "${BLUE}📊 Estado de los contenedores:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker"
echo ""
echo -e "${BLUE}💡 Comandos útiles:${NC}"
echo -e "  📋 Ver logs:     docker logs -f <container_name>"
echo -e "  🛑 Parar todo:   ./scripts/stop.sh"
echo -e "  🔄 Rebuild:      ./scripts/rebuild.sh"
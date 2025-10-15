#!/bin/bash

# 🚀 Setup Script - Reservas IoT
# Instalación completa desde cero con seed de datos

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Project directory
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo -e "${BLUE}🚀 Reservas IoT - Setup Completo${NC}"
echo -e "${BLUE}=================================${NC}"
echo -e "Directorio del proyecto: ${PROJECT_DIR}"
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

# Check dependencies
echo -e "${BLUE}📋 Verificando dependencias...${NC}"
command -v docker >/dev/null 2>&1 || { print_error "Docker no está instalado"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || command -v docker >/dev/null 2>&1 || { print_error "Docker Compose no está disponible"; exit 1; }
command -v node >/dev/null 2>&1 || { print_error "Node.js no está instalado"; exit 1; }
command -v npm >/dev/null 2>&1 || { print_error "npm no está instalado"; exit 1; }
print_status "Dependencias verificadas"

# Check if .env exists
cd "$PROJECT_DIR"
if [ ! -f ".env" ]; then
    print_warning "Archivo .env no encontrado"
    echo -e "${YELLOW}Creando archivo .env básico...${NC}"
    cat > .env << EOF
# Database Configuration
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
POSTGRES_DATABASE=reservas_iot

# Backend Configuration
NODE_ENV=development
JWT_SECRET=mi_jwt_secret_super_seguro_para_desarrollo

# MQTT Configuration
MQTT_BROKER_HOST=mqtt-broker
MQTT_BROKER_PORT=1883

# IoT Simulator
IOT_SIMULATOR_IMAGE=iot-simulator-real:latest
EOF
    print_status "Archivo .env creado"
else
    print_status "Archivo .env encontrado"
fi

# Clean everything
echo ""
echo -e "${BLUE}🧹 Limpiando contenedores e imágenes anteriores...${NC}"

# Stop and remove all project containers
print_info "Deteniendo contenedores..."
docker stop $(docker ps -q --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker" --filter "name=simulator-") 2>/dev/null || true

print_info "Eliminando contenedores..."
docker rm $(docker ps -aq --filter "name=iot_" --filter "name=postgres_db" --filter "name=mosquitto_broker" --filter "name=simulator-") 2>/dev/null || true

# Remove project images
print_info "Eliminando imágenes del proyecto..."
docker rmi $(docker images -q --filter "reference=reservas-iot-*" --filter "reference=iot-*") 2>/dev/null || true

# Remove unused volumes (optional)
print_info "Limpiando volúmenes no utilizados..."
docker volume prune -f 2>/dev/null || true

print_status "Limpieza completada"

# Build all images
echo ""
echo -e "${BLUE}🔨 Construyendo imágenes Docker...${NC}"

print_info "Construyendo imagen del backend..."
docker build --no-cache -t reservas-iot-backend:latest ./backend

print_info "Construyendo imagen del frontend..."
docker build --no-cache -t reservas-iot-frontend:latest ./frontend

print_info "Construyendo imagen del simulador IoT..."
cd iot-simulator
docker build --no-cache -t iot-simulator-real:latest -f Dockerfile.real .
cd "$PROJECT_DIR"

print_status "Imágenes construidas correctamente"

# Start services in order
echo ""
echo -e "${BLUE}🚀 Iniciando servicios...${NC}"

# Create network first
print_info "Creando red Docker..."
docker network create reservas-iot_default 2>/dev/null || true

print_info "Iniciando base de datos PostgreSQL..."
docker run -d \
    --name postgres_db \
    --network reservas-iot_default \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_PASSWORD=postgres123 \
    -e POSTGRES_DB=reservas_iot \
    -p 5432:5432 \
    -v pg_data:/var/lib/postgresql/data \
    postgres:16-alpine

print_info "Iniciando broker MQTT Mosquitto..."
docker run -d \
    --name mosquitto_broker \
    --network reservas-iot_default \
    -p 1883:1883 \
    -p 9001:9001 \
    -v ./mosquitto/config:/mosquitto/config \
    -v ./mosquitto/data:/mosquitto/data \
    eclipse-mosquitto:2.0.15 \
    mosquitto -c /mosquitto/config/mosquitto.conf

# Wait for database
print_info "Esperando que la base de datos esté lista..."
timeout=60
while ! docker exec postgres_db pg_isready -U postgres >/dev/null 2>&1; do
    sleep 2
    timeout=$((timeout - 2))
    if [ $timeout -le 0 ]; then
        print_error "Timeout esperando la base de datos"
        exit 1
    fi
done
print_status "Base de datos lista"

print_info "Iniciando backend NestJS..."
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
        exit 1
    fi
done
print_status "Backend listo"

print_info "Iniciando frontend React..."
docker run -d \
    --name iot_frontend \
    --network reservas-iot_default \
    -p 80:80 \
    -e VITE_API_BASE_URL=http://localhost:3000 \
    -e VITE_MQTT_BROKER_URL=ws://localhost:9001 \
    reservas-iot-frontend:latest

print_status "Todos los servicios iniciados"

# Run database seed
echo ""
echo -e "${BLUE}🌱 Ejecutando seed de la base de datos...${NC}"
print_info "Instalando dependencias del backend..."
docker exec iot_backend npm install

print_info "Ejecutando seed..."
docker exec iot_backend npm run seed

print_status "Seed completado"

# Show final status
echo ""
echo -e "${GREEN}🎉 ¡Setup completado exitosamente!${NC}"
echo -e "${GREEN}===================================${NC}"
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
echo -e "${GREEN}✨ ¡Listo para usar!${NC}"
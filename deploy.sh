#!/bin/bash

# Script para desplegar el sistema completo Reservas IoT
# Backend + Frontend + Database + MQTT Broker

echo "🚀 Desplegando Sistema de Reservas IoT..."
echo "=================================="

# Verificar que Docker está instalado
if ! command -v docker &> /dev/null; then
    echo "❌ Error: Docker no está instalado"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Error: Docker Compose no está instalado"
    exit 1
fi

# Limpiar contenedores previos
echo "🧹 Limpiando contenedores previos..."
docker-compose down

# Construir y levantar servicios
echo "🔨 Construyendo servicios..."
docker-compose build --no-cache

echo "🚀 Levantando servicios..."
docker-compose up -d

echo "⏳ Esperando que los servicios estén listos..."
sleep 10

# Verificar estado de los servicios
echo "📊 Estado de los servicios:"
docker-compose ps

echo ""
echo "✅ Sistema desplegado exitosamente!"
echo "=================================="
echo "🌐 Frontend: http://localhost"
echo "🔧 Backend API: http://localhost:3000"
echo "🗄️  Base de datos: localhost:5432"
echo "📡 MQTT Broker: localhost:1883 (WebSocket: 9001)"
echo ""
echo "📝 Para ver logs: docker-compose logs -f"
echo "🛑 Para detener: docker-compose down"
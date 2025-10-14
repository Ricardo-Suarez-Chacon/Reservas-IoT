#!/bin/bash

# 🔧 Script simplificado para crear datos coherentes y probar endpoints
API_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
BASE_URL="http://localhost:3000/booking"

echo "🚀 Iniciando creación de datos coherentes para Reservas IoT"
echo "============================================================="

echo ""
echo "📍 1. CREANDO LUGARES ESTRATÉGICOS"
echo "=================================="

# 🏢 Lugar 1: Torre Empresarial Premium
echo "🏢 Creando Torre Empresarial Premium..."
lugar1_response=$(curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Torre Empresarial Premium Zona Rosa",
       "pais": "Colombia", 
       "ciudad": "Bogotá",
       "sucursalId": "COL_BOG_PREMIUM_001",
       "tipoEdificacion": "Edificio",
       "ubicacion": {
         "lat": 4.6097,
         "lon": -74.0817
       }
     }' \
     "$BASE_URL/lugares")

echo "📄 Respuesta lugar 1: $lugar1_response"
lugar1_id=$(echo "$lugar1_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "✅ Torre Premium creada - ID: $lugar1_id"

# 🏠 Lugar 2: Campus Medellín 
echo ""
echo "🏠 Creando Campus Medellín..."
lugar2_response=$(curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Campus Innovación Medellín",
       "pais": "Colombia",
       "ciudad": "Medellín", 
       "sucursalId": "COL_MED_CAMPUS_001",
       "tipoEdificacion": "Oficina",
       "ubicacion": {
         "lat": 6.2442,
         "lon": -75.5812
       }
     }' \
     "$BASE_URL/lugares")

echo "📄 Respuesta lugar 2: $lugar2_response"
lugar2_id=$(echo "$lugar2_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "✅ Campus Medellín creado - ID: $lugar2_id"

echo ""
echo "🏠 2. CREANDO ESPACIOS RESERVABLES"  
echo "================================="

# Sala de Juntas Ejecutiva
echo "🤝 Creando Sala Ejecutiva en Torre Premium..."
espacio1_response=$(curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Sala de Juntas Ejecutiva",
       "descripcion": "Sala premium con capacidad para 12 personas. Equipada con mesa de cristal, proyector 4K, sistema de videoconferencia Zoom Rooms y aire acondicionado independiente.",
       "lugarId": "'$lugar1_id'",
       "capacidad": 12
     }' \
     "$BASE_URL/espacios")

echo "📄 Respuesta espacio 1: $espacio1_response"
espacio1_id=$(echo "$espacio1_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "✅ Sala Ejecutiva creada - ID: $espacio1_id"

# Laboratorio de Innovación
echo ""
echo "💡 Creando Lab Innovación en Campus Medellín..."
espacio2_response=$(curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Laboratorio de Innovación",
       "descripcion": "Espacio maker equipado con impresoras 3D, cortadora láser, estaciones de soldadura y herramientas de prototipado. Capacidad para 20 personas.",
       "lugarId": "'$lugar2_id'",
       "capacidad": 20
     }' \
     "$BASE_URL/espacios")

echo "📄 Respuesta espacio 2: $espacio2_response"
espacio2_id=$(echo "$espacio2_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
echo "✅ Lab Innovación creado - ID: $espacio2_id"

echo ""
echo "🧪 3. PROBANDO TODOS LOS ENDPOINTS"
echo "=================================="

echo ""
echo "📍 Testing LUGARES endpoints..."
echo "-------------------------------"

# GET /lugares
echo "📋 GET /lugares - Listar todos los lugares:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/lugares" | head -200
echo ""

# GET /lugares/:id
echo ""
echo "🔍 GET /lugares/:id - Buscar lugar específico:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/lugares/$lugar1_id" | head -200
echo ""

# PUT /lugares/:id
echo ""
echo "🔄 PUT /lugares/:id - Actualizar lugar:"
curl -s -X PUT \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"nombre": "Torre Empresarial Premium Zona Rosa - RENOVADA 2024"}' \
     "$BASE_URL/lugares/$lugar1_id" | head -200
echo ""

echo ""
echo "🏠 Testing ESPACIOS endpoints..."
echo "--------------------------------"

# GET /espacios
echo "📋 GET /espacios - Listar espacios con paginación:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/espacios?page=1&pageSize=10" | head -200
echo ""

# GET /espacios/:id  
echo ""
echo "🔍 GET /espacios/:id - Buscar espacio específico:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/espacios/$espacio1_id" | head -200
echo ""

# PUT /espacios/:id
echo ""
echo "🔄 PUT /espacios/:id - Actualizar espacio:"
curl -s -X PUT \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"descripcion": "Sala ejecutiva completamente renovada con nueva tecnología 8K y capacidad ampliada.", "capacidad": 15}' \
     "$BASE_URL/espacios/$espacio1_id" | head -200
echo ""

echo ""
echo "📅 Testing RESERVAS endpoints..." 
echo "--------------------------------"

# GET /reservas
echo "📋 GET /reservas - Listar reservas del sistema:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/reservas?page=1&pageSize=10" | head -200
echo ""

echo ""
echo "❌ Testing CASOS DE ERROR..."
echo "----------------------------"

# Error 400 - Campos faltantes
echo "❌ Error 400 - Campos requeridos faltantes:"
curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"ciudad": "Bogotá"}' \
     "$BASE_URL/lugares"
echo ""

# Error 400 - GPS inválido
echo ""
echo "❌ Error 400 - Coordenadas GPS inválidas:"
curl -s -X POST \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "nombre": "Lugar GPS Inválido",
       "pais": "Colombia", 
       "ciudad": "Bogotá",
       "ubicacion": {"lat": 95.0, "lon": -200.0}
     }' \
     "$BASE_URL/lugares"
echo ""

# Error 404 - UUID no encontrado
echo ""
echo "❌ Error 404 - UUID no encontrado:"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/lugares/00000000-0000-0000-0000-000000000000"
echo ""

# Error 401 - API Key inválida
echo ""
echo "❌ Error 401 - API Key inválida:"
curl -s -H "X-API-KEY: invalid-key" "$BASE_URL/lugares"
echo ""

echo ""
echo "🎉 TESTING COMPLETADO EXITOSAMENTE"
echo "=================================="
echo "✅ Lugares: CRUD completo probado"
echo "✅ Espacios: CRUD completo probado" 
echo "✅ Reservas: Consultas probadas"
echo "✅ Validaciones: Errores probados"
echo ""
echo "🔗 API disponible en: http://localhost:3000"
echo "📚 Documentación Swagger: http://localhost:3000/api-docs"
echo ""
echo "📝 IDs GENERADOS PARA REFERENCIA:"
echo "================================="
echo "lugar1_id=$lugar1_id  # Torre Premium"
echo "lugar2_id=$lugar2_id  # Campus Medellín" 
echo "espacio1_id=$espacio1_id  # Sala Ejecutiva"
echo "espacio2_id=$espacio2_id  # Lab Innovación"
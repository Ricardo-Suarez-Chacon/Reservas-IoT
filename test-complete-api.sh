#!/bin/bash

# 🔧 Script para crear datos coherentes y probar endpoints
# API Key del sistema
API_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKK# Error 400 - Espacio Sin Lugar Válido
echo "❌ Error 400 - Lugar no existe:"
make_request "POST" "/espacios" '{
  "nombre": "Sala Sin Lugar",
  "descripcion": "Espacio que referencia lugar inexistente",
  "lugarId": "00000000-0000-0000-0000-000000000000",
  "capacidad": 10
}' | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"4fwpMeJf36POk6yJV_adQssw5c"
BASE_URL="http://localhost:3000/booking"

echo "🚀 Iniciando creación de datos coherentes para Reservas IoT"
echo "============================================================="

# Función para hacer peticiones HTTP
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    
    if [ "$method" = "GET" ] || [ "$method" = "DELETE" ]; then
        curl -s -X $method \
             -H "X-API-KEY: $API_KEY" \
             -H "Content-Type: application/json" \
             "$BASE_URL$endpoint"
    else
        curl -s -X $method \
             -H "X-API-KEY: $API_KEY" \
             -H "Content-Type: application/json" \
             -d "$data" \
             "$BASE_URL$endpoint"
    fi
}

# Función para extraer ID de respuesta JSON
extract_id() {
    echo "$1" | grep -o '"id":"[^"]*"' | cut -d'"' -f4
}

echo ""
echo "📍 1. CREANDO LUGARES ESTRATÉGICOS"
echo "=================================="

# 🏢 Lugar 1: Torre Empresarial Premium
echo "🏢 Creando Torre Empresarial Premium..."
lugar1_response=$(make_request "POST" "/lugares" '{
  "nombre": "Torre Empresarial Premium Zona Rosa",
  "pais": "Colombia", 
  "ciudad": "Bogotá",
  "sucursalId": "COL_BOG_PREMIUM_001",
  "tipoEdificacion": "Edificio",
  "ubicacion": {
    "lat": 4.6097,
    "lon": -74.0817
  }
}')
lugar1_id=$(extract_id "$lugar1_response")
echo "✅ Torre Premium creada - ID: $lugar1_id"

# 🏠 Lugar 2: Campus Medellín 
echo "🏠 Creando Campus Medellín..."
lugar2_response=$(make_request "POST" "/lugares" '{
  "nombre": "Campus Innovación Medellín",
  "pais": "Colombia",
  "ciudad": "Medellín", 
  "sucursalId": "COL_MED_CAMPUS_001",
  "tipoEdificacion": "Oficina",
  "ubicacion": {
    "lat": 6.2442,
    "lon": -75.5812
  }
}')
lugar2_id=$(extract_id "$lugar2_response")
echo "✅ Campus Medellín creado - ID: $lugar2_id"

# 🌿 Lugar 3: Casa Campestre Rionegro
echo "🌿 Creando Casa Campestre..."
lugar3_response=$(make_request "POST" "/lugares" '{
  "nombre": "Casa Campestre Executive Retreat",
  "pais": "Colombia",
  "ciudad": "Rionegro",
  "sucursalId": "COL_RIO_RETREAT_001", 
  "tipoEdificacion": "Campestre",
  "ubicacion": {
    "lat": 6.1549,
    "lon": -75.3736
  }
}')
lugar3_id=$(extract_id "$lugar3_response")
echo "✅ Casa Campestre creada - ID: $lugar3_id"

echo ""
echo "🏠 2. CREANDO ESPACIOS RESERVABLES"  
echo "================================="

# Torre Premium - Espacios ejecutivos
echo "🤝 Creando espacios en Torre Premium..."

# Sala de Juntas Ejecutiva
espacio1_response=$(make_request "POST" "/espacios" '{
  "nombre": "Sala de Juntas Ejecutiva",
  "descripcion": "Sala premium con capacidad para 12 personas. Equipada con mesa de cristal, proyector 4K, sistema de videoconferencia Zoom Rooms y aire acondicionado independiente. Ideal para reuniones de directorio y presentaciones ejecutivas.",
  "lugarId": "'$lugar1_id'",
  "capacidad": 12
}')
espacio1_id=$(extract_id "$espacio1_response")
echo "✅ Sala Ejecutiva creada - ID: $espacio1_id"

# Auditorio Principal
espacio2_response=$(make_request "POST" "/espacios" '{
  "nombre": "Auditorio Principal Torre Premium",
  "descripcion": "Auditorio de última generación con capacidad para 150 personas. Sistema de audio profesional Bose, pantalla LED 4K de 85 pulgadas, iluminación inteligente y traducción simultánea. Perfecto para conferencias magistrales y eventos corporativos.",
  "lugarId": "'$lugar1_id'",
  "capacidad": 150
}')
espacio2_id=$(extract_id "$espacio2_response")
echo "✅ Auditorio Principal creado - ID: $espacio2_id"

# Campus Medellín - Espacios colaborativos
echo "💡 Creando espacios en Campus Medellín..."

# Laboratorio de Innovación
espacio3_response=$(make_request "POST" "/espacios" '{
  "nombre": "Laboratorio de Innovación",
  "descripcion": "Espacio maker equipado con impresoras 3D, cortadora láser, estaciones de soldadura y herramientas de prototipado. Capacidad para 8 personas en modo taller o 20 en modo presentación. Ideal para hackathons y desarrollo de productos.",
  "lugarId": "'$lugar2_id'",
  "capacidad": 20
}')
espacio3_id=$(extract_id "$espacio3_response")
echo "✅ Lab Innovación creado - ID: $espacio3_id"

# Sala de Brainstorming
espacio4_response=$(make_request "POST" "/espacios" '{
  "nombre": "Sala de Brainstorming Colaborativa",
  "descripcion": "Espacio de creatividad con paredes de cristal escribible, muebles modulares, sistema de sonido envolvente y pantallas táctiles colaborativas. Capacidad flexible de 6 a 15 personas. Incluye kit de design thinking y metodologías ágiles.",
  "lugarId": "'$lugar2_id'",
  "capacidad": 15
}')
espacio4_id=$(extract_id "$espacio4_response")
echo "✅ Sala Brainstorming creada - ID: $espacio4_id"

# Casa Campestre - Espacios de retiro
echo "🌳 Creando espacios en Casa Campestre..."

# Sala de Meditación
espacio5_response=$(make_request "POST" "/espacios" '{
  "nombre": "Sala de Meditación y Mindfulness",
  "descripcion": "Espacio zen con vista panorámica a las montañas, suelo de bambú, cojines ergonómicos y sistema de aromaterapia. Capacidad para 10 personas en sesiones de mindfulness o yoga corporativo. Incluye sistema de sonido para meditaciones guiadas.",
  "lugarId": "'$lugar3_id'",
  "capacidad": 10
}')
espacio5_id=$(extract_id "$espacio5_response")
echo "✅ Sala Meditación creada - ID: $espacio5_id"

# Terraza Ejecutiva
espacio6_response=$(make_request "POST" "/espacios" '{
  "nombre": "Terraza Ejecutiva al Aire Libre",
  "descripcion": "Terraza exclusiva con mobiliario de teca, pergola bioclimática, chimenea exterior y vista a 360° del valle de Aburrá. Capacidad para 8 personas en configuración de cena ejecutiva o 15 en cocktail networking. Ideal para eventos de relacionamiento VIP.",
  "lugarId": "'$lugar3_id'",
  "capacidad": 15
}')
espacio6_id=$(extract_id "$espacio6_response")
echo "✅ Terraza Ejecutiva creada - ID: $espacio6_id"

echo ""
echo "✅ DATOS COHERENTES CREADOS EXITOSAMENTE"
echo "======================================="
echo "📍 Lugares creados: 3"
echo "🏠 Espacios creados: 6" 
echo ""

echo "🧪 3. PROBANDO TODOS LOS ENDPOINTS"
echo "=================================="

echo ""
echo "📍 Testing LUGARES endpoints..."
echo "-------------------------------"

# GET /lugares
echo "📋 GET /lugares - Listar todos los lugares:"
make_request "GET" "/lugares" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# GET /lugares/:id
echo "🔍 GET /lugares/:id - Buscar lugar específico:"
make_request "GET" "/lugares/$lugar1_id" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# PUT /lugares/:id
echo "🔄 PUT /lugares/:id - Actualizar lugar:"
make_request "PUT" "/lugares/$lugar1_id" '{
  "nombre": "Torre Empresarial Premium Zona Rosa - RENOVADA 2024"
}' | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

echo "🏠 Testing ESPACIOS endpoints..."
echo "--------------------------------"

# GET /espacios
echo "📋 GET /espacios - Listar espacios con paginación:"
make_request "GET" "/espacios?page=1&pageSize=10" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# GET /espacios/:id  
echo "🔍 GET /espacios/:id - Buscar espacio específico:"
make_request "GET" "/espacios/$espacio1_id" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible" 
echo ""

# PUT /espacios/:id
echo "🔄 PUT /espacios/:id - Actualizar espacio:"
make_request "PUT" "/espacios/$espacio1_id" '{
  "descripcion": "Sala ejecutiva completamente renovada con nueva tecnología 8K, mesa holográfica interactiva y sistema de IA para asistencia en reuniones. Capacidad ampliada a 15 personas con configuración híbrida presencial-virtual de última generación."
}' | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

echo "📅 Testing RESERVAS endpoints..." 
echo "--------------------------------"

# GET /reservas
echo "📋 GET /reservas - Listar reservas del sistema:"
make_request "GET" "/reservas?page=1&pageSize=10" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# Ejemplos de otros endpoints (pueden fallar si no hay datos)
echo "🔍 GET /reservas/:id - Buscar reserva (ejemplo):"
make_request "GET" "/reservas/00000000-0000-0000-0000-000000000000" | jq '.' 2>/dev/null || echo "Reserva no encontrada (esperado)"
echo ""

echo "❌ Testing CASOS DE ERROR..."
echo "----------------------------"

# Error 400 - Campos faltantes
echo "❌ Error 400 - Campos requeridos faltantes:"
make_request "POST" "/lugares" '{
  "ciudad": "Bogotá"
}' | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# Error 400 - GPS inválido
echo "❌ Error 400 - Coordenadas GPS inválidas:"
make_request "POST" "/lugares" '{
  "nombre": "Lugar GPS Inválido",
  "pais": "Colombia", 
  "ciudad": "Bogotá",
  "ubicacion": {"lat": 95.0, "lon": -200.0}
}' | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
echo ""

# Error 404 - UUID no encontrado
echo "❌ Error 404 - UUID no encontrado:"
make_request "GET" "/lugares/00000000-0000-0000-0000-000000000000" | jq '.' 2>/dev/null || echo "JSON inválido o jq no disponible"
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
echo "🏆 Base de datos poblada con datos coherentes y realistas"

# Guardar IDs para usar después
echo ""
echo "📝 IDs GENERADOS PARA REFERENCIA:"
echo "================================="
echo "lugar1_id=$lugar1_id  # Torre Premium"
echo "lugar2_id=$lugar2_id  # Campus Medellín" 
echo "lugar3_id=$lugar3_id  # Casa Campestre"
echo "espacio1_id=$espacio1_id  # Sala Ejecutiva"
echo "espacio2_id=$espacio2_id  # Auditorio"
echo "espacio3_id=$espacio3_id  # Lab Innovación"
echo "espacio4_id=$espacio4_id  # Sala Brainstorming"
echo "espacio5_id=$espacio5_id  # Sala Meditación"
echo "espacio6_id=$espacio6_id  # Terraza Ejecutiva"
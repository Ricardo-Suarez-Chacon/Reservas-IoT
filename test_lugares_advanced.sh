#!/bin/bash

# 🧪 Script de prueba para endpoints avanzados de lugares
# Este script demuestra todas las funcionalidades implementadas

# Configuración
BASE_URL="http://localhost:3000"
API_KEY="your-secret-api-key-123"

echo "🚀 Iniciando pruebas del endpoint GET /booking/lugares con funcionalidades avanzadas"
echo "======================================================================================================"

echo ""
echo "📋 1. Obtener todos los lugares (compatibilidad hacia atrás)"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares" | jq '.pagination | {currentPage, perPage, total}'

echo ""
echo "📄 2. Paginación básica (página 1, 5 elementos)"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?page=1&per_page=5" | jq '.pagination'

echo ""
echo "🔤 3. Ordenamiento por país y ciudad"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?orderBy=pais,ciudad&per_page=3" | jq '.sort, .data[] | {nombre, pais, ciudad}'

echo ""
echo "🎯 4. Filtro por país (Colombia)"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?pais=Colombia&per_page=3" | jq '.filters, .pagination.total'

echo ""
echo "🏢 5. Filtro por tipo de edificación (Edificio)"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?tipoEdificacion=Edificio&per_page=3" | jq '.filters, .data[] | {nombre, tipoEdificacion}'

echo ""
echo "🔍 6. Búsqueda libre (Torre)"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?search=Torre&per_page=3" | jq '.filters, .data[] | {nombre, sucursalId}'

echo ""
echo "🔄 7. Consulta compleja: Colombia + Ordenado por ciudad + Paginado"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?pais=Colombia&orderBy=ciudad:desc&page=1&per_page=2" | jq '{filters, sort, pagination: .pagination | {currentPage, total, hasNext}}'

echo ""
echo "📊 8. Metadatos de respuesta"
echo "----------------------------------------------------------------------"
curl -s -H "X-API-KEY: $API_KEY" "$BASE_URL/booking/lugares?per_page=1" | jq '{timestamp, executionTimeMs, totalResults: .pagination.total}'

echo ""
echo "✅ Todas las pruebas completadas!"
echo "======================================================================================================"
# 🔒 API Security Documentation

## Estado Actual de Protección

**✅ TODOS LOS ENDPOINTS ESTÁN PROTEGIDOS** con API Key Authentication

## 🔑 Autenticación API Key

### Configuración
- **Variable de entorno**: `API_KEY`
- **Valor actual**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`
- **Header requerido**: `X-API-Key`

### Cómo hacer peticiones

#### ✅ Petición Autorizada:
```bash
curl -H "X-API-Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c" \
  http://localhost:3000/lugares
```

#### ❌ Petición No Autorizada:
```bash
curl http://localhost:3000/lugares
# Response: 401 Unauthorized
# {
#   "statusCode": 401,
#   "message": "API Key inválida o faltante. Acceso denegado."
# }
```

## 🛡️ Endpoints Protegidos

### Lugares (CRUD completo protegido)
- `GET /lugares?page=1&pageSize=10` - Listar lugares (paginado)
- `GET /lugares/:id` - Obtener lugar específico
- `POST /lugares` - Crear nuevo lugar
- `PUT /lugares/:id` - Actualizar lugar
- `DELETE /lugares/:id` - Eliminar lugar

### Espacios (CRUD completo protegido)
- `GET /espacios?page=1&pageSize=10` - Listar espacios (paginado)
- `GET /espacios/:id` - Obtener espacio específico
- `POST /espacios` - Crear nuevo espacio
- `PUT /espacios/:id` - Actualizar espacio
- `DELETE /espacios/:id` - Eliminar espacio

### Reservas (CRUD completo protegido)
- `GET /reservas?page=1&pageSize=10` - Listar reservas (paginado)
- `GET /reservas/:id` - Obtener reserva específica
- `POST /reservas` - Crear nueva reserva
- `PATCH /reservas/:id` - Actualizar reserva
- `DELETE /reservas/:id` - Eliminar reserva

## 🚀 Endpoints Públicos (Sin autenticación)

### Health Check
- `GET /health` - Estado del servicio (público)

```bash
curl http://localhost:3000/health
# Response:
# {
#   "status": "ok",
#   "timestamp": "2024-01-01T10:00:00.000Z",
#   "service": "reservas-iot-api"
# }
```

## 🔧 Implementación Técnica

### Guards Aplicados
- **Global Guard**: `ApiKeyGuard` aplicado a toda la aplicación
- **Decorator @Public**: Para endpoints que no requieren autenticación
- **Header Validation**: Validación estricta del header `X-API-Key`

### Seguridad
- **Configuración requerida**: API fallará si `API_KEY` no está configurada
- **Protección global**: Todos los endpoints protegidos por defecto
- **Excepciones controladas**: Solo endpoints marcados con `@Public` son accesibles sin autenticación

### Códigos de Estado
- **200**: Petición exitosa con API Key válida
- **401**: API Key inválida, faltante o no configurada
- **403**: Endpoint no autorizado (si aplica)

## 🧪 Testing de Seguridad

Los guards están probados con tests unitarios que cubren:
- ✅ Acceso permitido con API Key válida
- ✅ Acceso denegado con API Key inválida
- ✅ Acceso denegado sin API Key
- ✅ Acceso permitido a endpoints públicos
- ✅ Comportamiento cuando API_KEY no está configurada

## 📝 Notas de Desarrollo

1. **Cambiar API Key**: Modificar variable `API_KEY` en `.env`
2. **Endpoints públicos**: Usar decorator `@Public()` en controladores
3. **Testing**: Incluir header `X-API-Key` en tests de integración
4. **Producción**: Usar API Keys seguras y rotarlas regularmente
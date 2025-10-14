# 🌱 Database Seed

Este directorio contiene el sistema de seed para poblar la base de datos con datos coherentes de desarrollo y testing.

## 🎯 Datos Incluidos

### 🏢 **Lugares (2 sedes)**
| Lugar | UUID | País | Ciudad | Sucursal |
|-------|------|------|--------|----------|
| CoWork Centro | `d63f9fc3-8df5-4878-8b68-31cc0948c2bb` | Colombia | Bogotá | COWORK_CENTRO |
| CoWork Norte | `a1b2c3d4-e5f6-7890-abcd-ef1234567890` | Panamá | Ciudad de Panamá | COWORK_NORTE |

### 🏠 **Espacios (9 espacios)**

#### CoWork Centro (5 espacios)
- **Oficina Ejecutiva A** - `33dd6d4c-a877-48e0-ad8f-cecad2e382c3` - 4 personas
- **Sala de Reuniones Premium** - 12 personas  
- **Oficina Startup B** - 8 personas
- **Escritorios Compartidos - Zona 1** - 15 personas
- **Sala Focus** - 6 personas

#### CoWork Norte (4 espacios)  
- **Oficina Garden View** - 6 personas
- **Sala Brainstorm** - 10 personas
- **Estación Digital** - 12 personas
- **Oficina Freelancer** - 2 personas

**Total**: 75 personas de capacidad

## 🚀 Uso

### Ejecutar en Docker (Recomendado)
```bash
# Desde la raíz del proyecto
docker compose exec backend npm run seed
```

### Ejecutar localmente
```bash
cd backend
npm run seed
```

## 🧹 Limpieza y Recreación

El seed automáticamente:
1. **Limpia** todos los datos existentes de `espacios` y `lugares`
2. **Crea** los nuevos datos con UUIDs fijos
3. **Respeta** las relaciones de foreign key

## 🎯 UUIDs Importantes para Testing

Los siguientes UUIDs están **hardcoded** para facilitar las pruebas:

```javascript
// Lugar principal para tests
const LUGAR_CENTRO_ID = 'd63f9fc3-8df5-4878-8b68-31cc0948c2bb';

// Espacio principal para tests IoT  
const ESPACIO_OFICINA_A_ID = '33dd6d4c-a877-48e0-ad8f-cecad2e382c3';
```

Estos UUIDs son los mismos usados en:
- Tests E2E existentes
- Ejemplos de telemetría IoT
- Configuraciones de MQTT

## ⚡ Integración con Tests

El seed está diseñado para trabajar perfectamente con:
- ✅ **Tests E2E** - UUIDs conocidos
- ✅ **Tests de IoT** - Espacios con capacidades definidas  
- ✅ **Tests de reservas** - Lugares y espacios coherentes
- ✅ **Tests de alertas** - Umbrales de ocupación realistas

## 📊 Datos Realistas

Los espacios incluyen:
- **Capacidades coherentes**: 2-15 personas
- **Referencias alfanuméricas**: OFA-001, SRP-001, etc.
- **Descripciones detalladas**: Características y servicios
- **Ubicaciones reales**: Bogotá (Colombia) y Ciudad de Panamá con coordenadas

## 🔄 Ejecución Automática

Para automatizar en CI/CD:
```bash
# En Docker Compose
docker compose exec backend npm run seed

# En scripts de deploy
npm run build && npm run seed
```

## 📝 Customización

Para modificar los datos:
1. Edita `database.seed.ts`
2. Ejecuta `npm run build`  
3. Ejecuta `npm run seed`

> **Importante**: Mantén los UUIDs fijos para que los tests sigan funcionando.
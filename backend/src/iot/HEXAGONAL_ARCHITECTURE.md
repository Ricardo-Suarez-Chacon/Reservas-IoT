# Arquitectura Hexagonal - Módulo IoT

## Implementación Completada ✅

Hemos aplicado exitosamente la **arquitectura hexagonal** al módulo IoT, replicando el patrón establecido en el módulo booking y validando la consistencia arquitectónica del sistema.

## Estructura de Capas Implementada

### 🏗️ Domain Layer (`/domain/`)
**Responsabilidad**: Lógica de negocio pura para dispositivos IoT y alertas

```
domain/
├── entities/                          # Entidades de dominio IoT
│   ├── alerta.entity.ts               # Alertas de sistema
│   ├── device-desired.entity.ts       # Configuración deseada
│   ├── device-reported.entity.ts      # Estado reportado
│   └── telemetry-aggregation.entity.ts# Agregaciones de telemetría
├── repositories/                      # Interfaces de repositorios (puertos)
│   ├── alerta.repository.interface.ts
│   ├── device-desired.repository.interface.ts
│   ├── device-reported.repository.interface.ts
│   └── telemetry-aggregation.repository.interface.ts
└── services/                          # Servicios de dominio
    ├── alerta-domain.service.ts       # Lógica de alertas
    └── device-domain.service.ts       # Lógica de dispositivos
```

**Características Implementadas**:
- ✅ Entidades consolidadas desde `alertas/` y `gemelo-digital/`
- ✅ Validaciones de negocio para umbrales y configuraciones
- ✅ Reglas de alertas con histéresis y severidad
- ✅ Validaciones de telemetría y estados de dispositivos

### 🎯 Application Layer (`/application/`)
**Responsabilidad**: Casos de uso para procesamiento IoT

```
application/
└── use-cases/
    ├── process-telemetry.use-case.ts         # Procesar datos de sensores
    ├── update-device-state.use-case.ts       # Actualizar estado reportado
    └── update-device-configuration.use-case.ts # Actualizar configuración
```

**Casos de Uso Implementados**:
- ✅ **ProcessTelemetryUseCase**: Procesa CO2, ocupación y genera alertas automáticamente
- ✅ **UpdateDeviceStateUseCase**: Actualiza firmware y configuración reportada
- ✅ **UpdateDeviceConfigurationUseCase**: Configura umbrales y parámetros

### 🔧 Infrastructure Layer (`/infrastructure/`)
**Responsabilidad**: Adaptadores técnicos TypeORM

```
infrastructure/
└── repositories/
    ├── typeorm-alerta.repository.ts
    ├── typeorm-device-desired.repository.ts
    ├── typeorm-device-reported.repository.ts
    └── typeorm-telemetry-aggregation.repository.ts
```

**Características**:
- ✅ Implementa todas las interfaces del dominio
- ✅ Queries optimizadas con relaciones y paginación
- ✅ Upsert operations para estados de dispositivos
- ✅ Búsquedas por rango de fechas y alertas activas

### 🌐 Interfaces Layer (`/interfaces/`)
**Responsabilidad**: API REST para gestión IoT

```
interfaces/
├── controllers/
│   └── devices-hex.controller.ts      # API hexagonal para dispositivos
└── dtos/
    └── iot.dto.ts                     # DTOs de validación
```

**Endpoints Implementados**:
- ✅ `POST /iot/devices/telemetry` - Procesar telemetría
- ✅ `PUT /iot/devices/:id/configuration` - Configurar dispositivo
- ✅ `POST /iot/devices/:id/reported-state` - Estado reportado

## Lógica de Negocio Implementada

### 🚨 Sistema de Alertas
```typescript
// Reglas de alertas implementadas en AlertaDomainService
- CO2 > 1000 PPM → Alerta CO2
- Ocupación > límite → Alerta OCCUPANCY_MAX  
- Ocupación cuando no debería → OCCUPANCY_UNEXPECTED
- Histéresis del 10% para resolución automática
- Severidad basada en duración (LOW/MEDIUM/HIGH/CRITICAL)
```

### 🔧 Gestión de Dispositivos
```typescript
// Validaciones en DeviceDomainService
- Intervalo de muestreo: 10s - 3600s
- Umbral CO2: 400-5000 PPM
- Versión firmware: formato semver
- Estado obsoleto: > 15 minutos sin reporte
- Drift detection entre deseado/reportado
```

### 📊 Procesamiento de Telemetría
```typescript
// Flujo en ProcessTelemetryUseCase
1. Validar espacio existe
2. Procesar alerta CO2 si aplicable
3. Procesar alerta ocupación si aplicable
4. Aplicar reglas de dominio automáticamente
5. Crear/resolver alertas según umbrales
```

## Inversión de Dependencias

### Tokens de Inyección IoT
```typescript
export const ALERTA_REPOSITORY_TOKEN = 'ALERTA_REPOSITORY';
export const DEVICE_REPORTED_REPOSITORY_TOKEN = 'DEVICE_REPORTED_REPOSITORY';
export const DEVICE_DESIRED_REPOSITORY_TOKEN = 'DEVICE_DESIRED_REPOSITORY';
export const TELEMETRY_AGGREGATION_REPOSITORY_TOKEN = 'TELEMETRY_AGGREGATION_REPOSITORY';
```

### Configuración en IotModule
```typescript
{
  provide: ALERTA_REPOSITORY_TOKEN,
  useClass: TypeOrmAlertaRepository,
},
// ... otros repositorios
```

## Compatibilidad y Migración

### Coexistencia Legacy ✅
```typescript
// Nueva arquitectura hexagonal
DevicesHexController -> ProcessTelemetryUseCase -> AlertaDomainService

// Legacy (mantenido temporalmente)
GemeloDigitalController -> GemeloDigitalService
AlertasService (mantiene ITelemetryMessageHandler)
```

### Handlers MQTT Mantenidos
```typescript
// Compatibility tokens mantienen messaging funcionando
IOT_REPORTED_HANDLER_TOKEN -> GemeloDigitalService
IOT_TELEMETRY_HANDLER_TOKEN -> AlertasService
```

## Validación del Patrón

### ✅ Consistencia Arquitectónica
- **Mismo patrón** que módulo booking
- **Misma estructura** de capas domain/application/infrastructure/interfaces
- **Mismos principios** de dependency inversion y repository pattern

### ✅ Escalabilidad Demostrada
- **Fácil replicación** del patrón entre módulos
- **Interfaces claras** para testing y mocking
- **Separación limpia** entre lógica de negocio e infraestructura

### ✅ Mantenibilidad Mejorada
- **Responsabilidades claras** en cada capa
- **Testabilidad** con inyección de dependencias
- **Evolución independiente** de componentes

## Beneficios Conseguidos

### 🔬 **Validación del Patrón**
- ✅ Arquitectura hexagonal **replicable** entre módulos
- ✅ **Consistencia** en separación de capas
- ✅ **Estándares** establecidos para futuros módulos

### 🚀 **Mejoras Técnicas**
- ✅ **Lógica de negocio** centralizada en servicios de dominio
- ✅ **Casos de uso** claros y testeables
- ✅ **Repositories** con interfaces segregadas
- ✅ **Controllers** enfocados en adaptación HTTP

### 🛡️ **Robustez**
- ✅ **Validaciones** en múltiples capas
- ✅ **Error handling** consistente
- ✅ **Type safety** con TypeScript estricto

### 📈 **Preparación Futura**
- ✅ **Fácil migración** de código legacy
- ✅ **Extensibilidad** para nuevos casos de uso
- ✅ **Base sólida** para microservicios

## Endpoints Disponibles

### Nueva Arquitectura Hexagonal
```bash
# Procesar telemetría
POST /iot/devices/telemetry
{
  "espacioId": "uuid",
  "co2": 1200,
  "occupancy": 15,
  "ts": "2024-12-15T10:00:00Z"
}

# Configurar dispositivo
PUT /iot/devices/{espacioId}/configuration
{
  "samplingIntervalSec": 30,
  "co2AlertThreshold": 800
}

# Estado reportado
POST /iot/devices/{espacioId}/reported-state
{
  "samplingIntervalSec": 30,
  "firmwareVersion": "1.2.3",
  "ts": "2024-12-15T10:00:00Z"
}
```

### Legacy (Mantenido)
```bash
GET|POST|PUT|DELETE /gemelo-digital/*
```

## Próximos Pasos

### 1. Extensión de Casos de Uso
- `GetDeviceStatusUseCase` - Estado actual del dispositivo
- `ListActiveAlertsUseCase` - Alertas activas del sistema
- `ResolveAlertUseCase` - Resolución manual de alertas
- `GetTelemetryHistoryUseCase` - Histórico de telemetría

### 2. Migración Legacy Completa
- Migrar `GemeloDigitalController` a arquitectura hexagonal
- Actualizar `AlertasService` para usar repositorios domain
- Unificar endpoints en controladores hexagonales

### 3. Optimizaciones
- Caching de configuraciones de dispositivos
- Batch processing de telemetría
- Real-time notifications para alertas críticas

## Comandos de Verificación

```bash
# Compilar con nueva arquitectura
npm run build

# Verificar estructura hexagonal
find src/iot -name "*.ts" | grep -E "(domain|application|infrastructure|interfaces)"

# Ejecutar tests IoT
npm run test -- iot
```

---

## 🎉 Fase 3B Completada - IoT Module

**✅ Arquitectura hexagonal aplicada exitosamente al módulo IoT**

- **Patrón validado**: Misma estructura que booking module
- **Compatibilidad mantenida**: Legacy services funcionando en paralelo  
- **Base establecida**: Estándar para futuros módulos
- **Compilación exitosa**: Sin errores de TypeScript

**Próximo paso recomendado**: Migración del código legacy de booking para unificar completamente la arquitectura hexagonal en ambos módulos.
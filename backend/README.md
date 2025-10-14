# 🏢 Sistema de Reservas IoT - Backend

Sistema de gestión de reservas con integración IoT para espacios de coworking. Construido con NestJS, TypeScript y arquitectura hexagonal.

## 📋 Descripción

Sistema completo de gestión de reservas que incluye:
- **🏢 Gestión de Lugares**: CRUD de ubicaciones físicas
- **🏠 Gestión de Espacios**: Salas y áreas reservables
- **📅 Sistema de Reservas**: Con límites de negocio y validaciones
- **🌐 Integración IoT**: Telemetría en tiempo real (MQTT)
- **📊 Dashboard**: Monitoreo y alertas automáticas
- **🔐 Autenticación**: API Key para seguridad

## 🚀 Configuración del Proyecto

```bash
# Instalar dependencias
$ yarn install

# Variables de entorno
$ cp .env.example .env
```

## 🔧 Compilación y Ejecución

```bash
# Desarrollo
$ yarn run start

# Modo watch (recomendado para desarrollo)
$ yarn run start:dev

# Producción
$ yarn run start:prod
```

## 🧪 Pruebas

### Pruebas Unitarias
```bash
# Ejecutar todas las pruebas unitarias
$ yarn run test

# Modo watch
$ yarn run test:watch

# Cobertura de código
$ yarn run test:cov
```

### 🎯 Pruebas E2E (End-to-End)

**Estado Actual**: ✅ **65/65 pruebas pasando (100%)**

```bash
# Ejecutar todas las pruebas E2E
$ yarn run test:e2e

# Ejecutar suite específica
$ yarn run test:e2e -- booking-integration.e2e-spec.ts
```

#### 📊 Cobertura de Pruebas E2E

| Suite | Pruebas | Estado | Descripción |
|-------|---------|--------|-------------|
| **booking-integration** | 15 ✅ | 100% | Integración completa del módulo booking |
| **booking-simple** | 8 ✅ | 100% | Pruebas básicas de booking |
| **iot-telemetry** | Variable ✅ | 100% | Telemetría IoT y MQTT |
| **iot-dashboard** | Variable ✅ | 100% | Dashboard y monitoreo |
| **app** | 1 ✅ | 100% | Aplicación básica |

#### 🎯 Funcionalidades Probadas

##### 🏢 **Módulo Booking**
- **CRUD Lugares**: Crear, leer, actualizar, eliminar ubicaciones
- **CRUD Espacios**: Gestión de salas y áreas reservables
- **CRUD Reservas**: Sistema completo de reservas
- **Reglas de Negocio**: 
  - ✅ Límite de 3 reservas por semana por usuario
  - ✅ Validación de conflictos de horario
  - ✅ Validación de horarios de negocio
- **Autenticación**: API Key requerida para todos los endpoints
- **Manejo de Errores**: Validaciones y respuestas apropiadas

##### 📡 **Módulo IoT**
- **Telemetría MQTT**: Recepción de datos de sensores
- **Agregaciones**: Procesamiento de datos en tiempo real
- **Alertas**: Sistema automático de notificaciones
- **Dashboard**: Visualización de datos y métricas

### 🔧 Configuración de Pruebas

Las pruebas E2E utilizan:
- **Base de datos**: PostgreSQL (misma que producción)
- **MQTT**: Mosquitto broker
- **Autenticación**: API Key de prueba
- **Limpieza**: Datos se limpian automáticamente

## 🌐 API Endpoints

### 🔐 Autenticación
Todos los endpoints requieren header `X-API-KEY`

### 🏢 Booking Module
```
GET    /booking/lugares           # Listar lugares
POST   /booking/lugares           # Crear lugar
GET    /booking/lugares/:id       # Obtener lugar por ID
PUT    /booking/lugares/:id       # Actualizar lugar
DELETE /booking/lugares/:id       # Eliminar lugar

GET    /booking/espacios          # Listar espacios
POST   /booking/espacios          # Crear espacio
GET    /booking/espacios/:id      # Obtener espacio por ID
PUT    /booking/espacios/:id      # Actualizar espacio
DELETE /booking/espacios/:id      # Eliminar espacio

GET    /booking/reservas          # Listar reservas
POST   /booking/reservas          # Crear reserva
GET    /booking/reservas/:id      # Obtener reserva por ID
PUT    /booking/reservas/:id      # Actualizar reserva
DELETE /booking/reservas/:id      # Eliminar reserva
```

### 📊 IoT Module
```
GET    /iot/dashboard             # Dashboard general
GET    /iot/dashboard/lugar/:id   # Dashboard por lugar
GET    /iot/dashboard/espacio/:id # Dashboard por espacio
```

## 🏗️ Arquitectura

- **Patrón**: Hexagonal Architecture (Ports & Adapters)
- **Base de datos**: PostgreSQL con TypeORM
- **Mensajería**: MQTT para IoT
- **Validación**: Class-validator y DTOs
- **Documentación**: Swagger/OpenAPI

## 📁 Estructura del Proyecto

```
src/
├── booking/                 # Módulo de reservas
│   ├── application/         # Casos de uso
│   ├── domain/             # Entidades y servicios de dominio
│   ├── infrastructure/     # Repositorios y adaptadores
│   └── interfaces/         # Controladores y DTOs
├── iot/                    # Módulo IoT
├── shared/                 # Código compartido
└── main.ts                # Punto de entrada
```

## 🚀 Despliegue

### Docker Compose
```bash
# Levantar todos los servicios
$ docker compose up -d

# Solo base de datos y MQTT
$ docker compose up -d postgres_db mosquitto_broker
```

### Servicios Incluidos
- **PostgreSQL**: Base de datos principal
- **Mosquitto**: Broker MQTT para IoT
- **Backend**: API NestJS

## 📝 Variables de Entorno

```env
# Base de datos
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=iot_user
POSTGRES_PASSWORD=iot_password_123
POSTGRES_DATABASE=coworking_db

# MQTT
MQTT_BROKER_URL=mqtt://localhost:1883

# API
API_PORT=3000
API_KEY=your-api-key-here
```

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver [LICENSE](LICENSE) para detalles.

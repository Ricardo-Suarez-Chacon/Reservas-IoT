# 🚀 Scripts de Gestión - Reservas IoT

Este directorio contiene scripts automatizados para gestionar todo el ciclo de vida del proyecto **Reservas IoT**.

## 📋 Scripts Disponibles

### 🔧 `setup.sh` - Instalación Completa desde Cero
**Uso:** `./scripts/setup.sh`

**¿Cuándo usarlo?**
- Primera instalación del proyecto
- Después de clonar el repositorio
- Cuando quieras empezar completamente desde cero

**¿Qué hace?**
- ✅ Verifica dependencias (Docker, Node.js, npm)
- 🧹 Limpia contenedores e imágenes anteriores
- 📁 Crea archivo `.env` si no existe
- 🔨 Construye todas las imágenes Docker sin cache
- 🚀 Inicia todos los servicios en orden correcto
- 🌱 Ejecuta el seed de la base de datos
- 📊 Muestra estado final y URLs de acceso

**Tiempo estimado:** 3-5 minutos

---

### 🚀 `start.sh` - Iniciar Servicios
**Uso:** `./scripts/start.sh`

**¿Cuándo usarlo?**
- Para iniciar el proyecto después de haberlo parado
- Reiniciar servicios tras un reinicio del sistema
- Cuando las imágenes ya existen

**¿Qué hace?**
- 🔍 Verifica que las imágenes Docker existen
- 🚀 Inicia servicios en orden (DB → MQTT → Backend → Frontend)
- ⏰ Espera health checks de cada servicio
- 📊 Muestra estado final y URLs de acceso

**Tiempo estimado:** 30-60 segundos

---

### 🛑 `stop.sh` - Parar y Limpiar
**Uso:** 
```bash
./scripts/stop.sh              # Parar servicios conservando datos
./scripts/stop.sh --clean      # Parar y eliminar volúmenes (datos)
./scripts/stop.sh --force      # Forzar parada de contenedores
```

**¿Cuándo usarlo?**
- Para parar todos los servicios
- Antes de un rebuild completo
- Para liberar recursos del sistema
- **Soluciona el problema de simuladores dinámicos que quedan corriendo**

**¿Qué hace?**
- 🛑 Para servicios principales (frontend, backend, DB, MQTT)
- 🤖 **Encuentra y elimina TODOS los simuladores dinámicos**
- 🌐 Limpia contenedores de la red del proyecto
- 🧹 Opcionalmente elimina volúmenes de datos (`--clean`)
- 🗑️ Limpia redes no utilizadas

**Opciones:**
- `--clean`: Elimina también los volúmenes (¡ADVERTENCIA: perdida de datos!)
- `--force`: Usa `docker kill` en lugar de `docker stop`

---

### 🔄 `rebuild.sh` - Reconstruir Imágenes
**Uso:**
```bash
./scripts/rebuild.sh                    # Reconstruir todo
./scripts/rebuild.sh --frontend         # Solo frontend  
./scripts/rebuild.sh --backend          # Solo backend
./scripts/rebuild.sh --backend --seed   # Backend + seed
./scripts/rebuild.sh --simulator        # Solo simulador IoT
./scripts/rebuild.sh --all --seed       # Todo + seed
```

**¿Cuándo usarlo?**
- Después de cambios en el código
- Cuando Docker muestra versiones antiguas
- Para garantizar que usas la última versión

**¿Qué hace?**
- 🛑 Para y elimina contenedores específicos
- 🗑️ Elimina imágenes antiguas
- 🔨 Reconstruye imágenes sin cache (`--no-cache`)
- 🚀 Reinicia servicios con nuevas imágenes
- 🌱 Opcionalmente ejecuta seed (`--seed`)

**Opciones:**
- `--backend`: Solo reconstruir backend
- `--frontend`: Solo reconstruir frontend  
- `--simulator`: Solo reconstruir simulador IoT
- `--all`: Reconstruir todo (por defecto)
- `--seed`: Ejecutar seed después del rebuild del backend

---

## 🎯 Flujos de Trabajo Típicos

### 🆕 Primera vez con el proyecto
```bash
./scripts/setup.sh
```

### 📈 Desarrollo diario
```bash
# Iniciar trabajo
./scripts/start.sh

# Después de cambios en frontend
./scripts/rebuild.sh --frontend

# Después de cambios en backend
./scripts/rebuild.sh --backend --seed

# Terminar trabajo
./scripts/stop.sh
```

### 🔧 Solucionar problemas de versiones
```bash
./scripts/stop.sh --force
./scripts/rebuild.sh --all
```

### 🧹 Limpiar completamente y empezar de nuevo
```bash
./scripts/stop.sh --clean
./scripts/setup.sh
```

---

## 🚨 Solución a Problemas Comunes

### ❓ "El frontend muestra una versión antigua"
```bash
./scripts/rebuild.sh --frontend
```

### ❓ "Los simuladores IoT siguen corriendo después de docker-compose down"
```bash
./scripts/stop.sh
# Este script encuentra y mata TODOS los simuladores dinámicos
```

### ❓ "El backend no responde o tiene errores"
```bash
./scripts/rebuild.sh --backend --seed
```

### ❓ "Problemas de permisos o red"
```bash
./scripts/stop.sh --force
./scripts/setup.sh
```

### ❓ "Quiero empezar completamente desde cero"
```bash
./scripts/stop.sh --clean  # ¡CUIDADO: Elimina datos!
./scripts/setup.sh
```

---

## 📊 URLs y Servicios

Después de ejecutar los scripts, tendrás acceso a:

- 🌐 **Frontend:** http://localhost:80
- 🔧 **Backend API:** http://localhost:3000
- 📊 **Swagger/OpenAPI:** http://localhost:3000/api
- 🗄️ **PostgreSQL:** localhost:5432
- 📡 **MQTT Broker:** localhost:1883
- 🌐 **MQTT WebSocket:** ws://localhost:9001

---

## 🛠️ Personalización

### Variables de Entorno
Los scripts crean automáticamente un archivo `.env` con valores por defecto. Puedes modificarlo según tus necesidades:

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
POSTGRES_DATABASE=reservas_iot
NODE_ENV=development
JWT_SECRET=mi_jwt_secret_super_seguro_para_desarrollo
```

### Agregar más scripts
Para agregar nuevos scripts:
1. Créalos en el directorio `scripts/`
2. Hazlos ejecutables: `chmod +x scripts/nuevo_script.sh`
3. Sigue la convención de colores y mensajes de los scripts existentes

---

## 🆘 Comandos Útiles Adicionales

```bash
# Ver logs en tiempo real
docker logs -f iot_backend
docker logs -f iot_frontend

# Ver todos los contenedores
docker ps -a

# Ver imágenes
docker images

# Conectar a la base de datos
docker exec -it postgres_db psql -U postgres -d reservas_iot

# Ver contenedores en la red del proyecto
docker network inspect reservas-iot_default
```

---

## 📝 Notas Importantes

- ⚠️ El flag `--clean` en `stop.sh` **ELIMINA TODOS LOS DATOS** de la base de datos
- 🔄 Los scripts están diseñados para ser **idempotentes** (puedes ejecutarlos múltiples veces)
- 🎯 Los scripts manejan automáticamente la **creación de redes** Docker
- 🤖 El script `stop.sh` es la **solución definitiva** para eliminar simuladores dinámicos
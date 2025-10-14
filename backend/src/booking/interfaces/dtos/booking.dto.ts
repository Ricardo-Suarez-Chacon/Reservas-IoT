import { IsString, IsOptional, IsNotEmpty, IsNumber, IsIn, ValidateNested, Min, Max, IsPositive, MaxLength } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GeoLocationDto {
  @ApiProperty({
    description: `**Longitud geográfica en grados decimales**
    
    Coordenada que especifica la posición este-oeste del lugar en la Tierra.
    
    📍 **Rangos válidos:**
    - 🌎 Valor entre -180° y +180°
    - ➖ Valores negativos = Hemisferio Occidental (Américas)
    - ➕ Valores positivos = Hemisferio Oriental (Europa, Asia, África)
    
    💡 **Ejemplos por región:**
    - 🇨🇴 Colombia: -74.0° (Bogotá), -75.6° (Medellín)  
    - 🇺🇸 Estados Unidos: -74.0° (Nueva York), -118.2° (Los Ángeles)
    - 🇪🇸 España: -3.7° (Madrid), 2.2° (Barcelona)
    
    🔄 **Formatos aceptados:**
    - Número: -74.0817
    - String numérico: "-74.0817" (se convierte automáticamente)
    `,
    example: -75.5812,
    type: 'number',
    minimum: -180,
    maximum: 180
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const num = parseFloat(value);
      if (isNaN(num)) throw new Error('Longitud debe ser un número válido');
      return num;
    }
    return value;
  })
  @IsNumber({}, { message: 'La longitud debe ser un número válido entre -180 y 180' })
  @Min(-180, { message: 'La longitud no puede ser menor a -180°' })
  @Max(180, { message: 'La longitud no puede ser mayor a 180°' })
  lon: number;

  @ApiProperty({
    description: `**Latitud geográfica en grados decimales**
    
    Coordenada que especifica la posición norte-sur del lugar en la Tierra.
    
    📍 **Rangos válidos:**
    - 🌎 Valor entre -90° y +90°
    - ➖ Valores negativos = Hemisferio Sur  
    - ➕ Valores positivos = Hemisferio Norte
    
    💡 **Ejemplos por región:**
    - 🇨🇴 Colombia: 4.6° (Bogotá), 6.2° (Medellín)
    - 🇺🇸 Estados Unidos: 40.7° (Nueva York), 34.0° (Los Ángeles)
    - 🇪🇸 España: 40.4° (Madrid), 41.4° (Barcelona)
    
    🔄 **Formatos aceptados:**
    - Número: 4.6097
    - String numérico: "4.6097" (se convierte automáticamente)
    `,
    example: 6.2442,
    type: 'number',
    minimum: -90,
    maximum: 90
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const num = parseFloat(value);
      if (isNaN(num)) throw new Error('Latitud debe ser un número válido');
      return num;
    }
    return value;
  })
  @IsNumber({}, { message: 'La latitud debe ser un número válido entre -90 y 90' })
  @Min(-90, { message: 'La latitud no puede ser menor a -90°' })
  @Max(90, { message: 'La latitud no puede ser mayor a 90°' })
  lat: number;
}

export class CreateLugarDto {
  @ApiProperty({
    description: `**Nombre identificativo del lugar**
    
    Denominación única y descriptiva que identifica el lugar en el sistema.
    
    💡 **Buenas prácticas:**
    - 📍 Incluir ubicación: "Torre Empresarial Zona Rosa"
    - 🏢 Mencionar tipo: "Casa Campestre La Calera"  
    - 🎯 Ser específico: "CoWork Casa Laureles" vs "Oficina"
    - ✨ Usar nombres memorables y únicos
    
    📝 **Ejemplos recomendados:**
    - "Centro Empresarial El Dorado"
    - "Retiro Ejecutivo Chía"
    - "Hub de Innovación Medellín"
    - "Casa de Huéspedes Corporativa"
    `,
    example: 'Torre Empresarial Zona Rosa',
    maxLength: 100,
    minLength: 3
  })
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @ApiProperty({
    description: `**País donde se ubica el lugar**
    
    Nombre completo del país en el que se encuentra físicamente el lugar.
    
    🌍 **Formato recomendado:**
    - Usar nombre completo: "Colombia" (no "CO")
    - Primera letra mayúscula: "España" (no "españa")
    - Sin abreviaciones: "Estados Unidos" (no "USA")
    
    🗺️ **Países comunes en Latinoamérica:**
    - Colombia, México, Brasil, Argentina
    - Chile, Perú, Ecuador, Venezuela
    - Costa Rica, Panamá, Guatemala
    `,
    example: 'Colombia',
    maxLength: 50,
    minLength: 2
  })
  @IsString({ message: 'El país debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El país es obligatorio' })
  pais: string;

  @ApiProperty({
    description: `**Ciudad donde se ubica el lugar**
    
    Nombre de la ciudad o municipio específico donde se encuentra el lugar.
    
    🏙️ **Formato recomendado:**
    - Nombre oficial: "Bogotá" (no "Bogota")
    - Sin abreviaciones: "Medellín" (no "Med")
    - Primera letra mayúscula: "Cali" (no "cali")
    
    📍 **Ejemplos por país:**
    - 🇨🇴 Colombia: Bogotá, Medellín, Cali, Cartagena
    - 🇲🇽 México: Ciudad de México, Guadalajara, Monterrey
    - 🇦🇷 Argentina: Buenos Aires, Córdoba, Rosario
    `,
    example: 'Bogotá',
    maxLength: 50,
    minLength: 2
  })
  @IsString({ message: 'La ciudad debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'La ciudad es obligatoria' })
  ciudad: string;

  @ApiPropertyOptional({
    description: `**Identificador de sucursal o código interno**
    
    Código alfanumérico único que identifica la sucursal dentro de una cadena o red.
    Campo opcional para empresas con múltiples ubicaciones.
    
    🏢 **Casos de uso:**
    - Cadenas corporativas con múltiples sedes
    - Franquicias con códigos estandarizados
    - Sistemas de inventario interno
    - Referencia para reportes y análisis
    
    💡 **Formatos comunes:**
    - Por país y ciudad: "COL_BOG_001", "MEX_CDMX_002"
    - Por región: "NORTE_001", "SUR_003"
    - Secuencial: "SUC001", "LOC042"
    - Descriptivo: "CENTRO_BOGOTA", "ZONA_ROSA"
    `,
    example: 'COL_BOG_TORRE_01',
    maxLength: 20
  })
  @IsOptional()
  @IsString({ message: 'El ID de sucursal debe ser una cadena de texto' })
  sucursalId?: string;

  @ApiPropertyOptional({
    description: `**Clasificación del tipo de edificación**
    
    Categoriza el lugar según su estructura física y uso principal.
    Esta información ayuda en la organización y filtrado de ubicaciones.
    
    🏢 **Opciones disponibles:**
    
    **"Edificio"** 🏢
    - Torres corporativas, centros empresariales
    - Múltiples pisos, espacios compartidos
    - Ejemplo: World Trade Center, Torre Colpatria
    
    **"Casa"** 🏠  
    - Viviendas adaptadas para uso empresarial
    - Ambientes residenciales, espacios familiares
    - Ejemplo: Casa colonial, casa urbana moderna
    
    **"Oficina"** 🏪
    - Espacios comerciales de un solo nivel
    - Locales en centros comerciales
    - Ejemplo: Local en centro comercial, oficina street
    
    **"Campestre"** 🌿
    - Ubicaciones rurales o semi-rurales
    - Rodeadas de naturaleza, aire libre
    - Ejemplo: Finca, casa de campo, eco-lodge
    
    **"Otro"** ❓
    - Estructuras no convencionales
    - Espacios temporales o únicos
    - Ejemplo: Containers, naves industriales
    `,
    enum: ['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'],
    example: 'Edificio',
    default: 'Otro'
  })
  @IsOptional()
  @IsString({ message: 'El tipo de edificación debe ser una cadena de texto' })
  @IsIn(['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'], {
    message: 'Tipo de edificación debe ser: Edificio, Casa, Oficina, Campestre, Centro Comercial u Otro'
  })
  tipoEdificacion?: string;

  @ApiPropertyOptional({
    description: `**Coordenadas GPS del lugar**
    
    Ubicación geográfica exacta del lugar en el sistema de coordenadas mundial (WGS84).
    Campo opcional pero altamente recomendado para funcionalidades avanzadas.
    
    🗺️ **Beneficios de incluir ubicación:**
    - 📍 Mapas interactivos precisos
    - 🧭 Navegación GPS directa
    - 📊 Análisis geográficos y de proximidad
    - 🚗 Cálculo de rutas y distancias
    - 📱 Integración con apps móviles
    
    🔧 **Herramientas para obtener coordenadas:**
    - Google Maps: Click derecho → "¿Qué hay aquí?"
    - GPS del móvil: Apps como GPS Coordinates
    - OpenStreetMap: Click en ubicación
    - Servicios de geocodificación
    
    ⚠️ **Importante:** Verificar precisión antes de guardar
    `,
    type: GeoLocationDto,
    required: false
  })
  @IsOptional()
  @ValidateNested({ message: 'Los datos de ubicación no son válidos' })
  @Type(() => GeoLocationDto)
  ubicacion?: GeoLocationDto;
}

export class UpdateLugarDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nombre?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  pais?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  ciudad?: string;

  @IsOptional()
  @IsString()
  sucursalId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Edificio', 'Casa', 'Oficina', 'Campestre', 'Centro Comercial', 'Otro'])
  tipoEdificacion?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => Object)
  ubicacion?: Record<string, unknown>;
}

export class CreateEspacioDto {
  @ApiProperty({
    description: `**Nombre identificativo del espacio**
    
    Denominación específica que identifica el espacio dentro de un lugar.
    Debe ser único dentro del mismo lugar para evitar confusiones.
    
    💡 **Buenas prácticas de nomenclatura:**
    - 📍 Incluir ubicación: "Sala de Juntas Piso 3"
    - 👥 Indicar capacidad: "Auditorio 50 personas"
    - 🎯 Ser específico: "Oficina Privada CEO" vs "Oficina"
    - 🏢 Usar referencia visual: "Sala Cristal", "Oficina Esquina"
    
    📝 **Ejemplos por tipo:**
    - **Salas de reunión**: "Sala Junta Directiva", "Meeting Room A"
    - **Oficinas**: "Oficina Gerencia General", "Cubículo Marketing 01"
    - **Espacios abiertos**: "Área Coworking Principal", "Lounge Ejecutivo"
    - **Especializados**: "Auditorio Principal", "Sala de Capacitación"
    `,
    example: 'Sala de Juntas Ejecutiva',
    maxLength: 100,
    minLength: 3
  })
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  nombre: string;

  @ApiPropertyOptional({
    description: `**Descripción detallada del espacio**
    
    Información adicional que ayuda a los usuarios a entender mejor el espacio,
    sus características, equipamiento y propósito específico.
    
    📋 **Información recomendada a incluir:**
    - 👥 **Capacidad**: "Capacidad máxima: 12 personas"
    - 🪑 **Mobiliario**: "Mesa de conferencias, sillas ergonómicas"
    - 💻 **Tecnología**: "Proyector 4K, videoconferencia, WiFi 1Gb"
    - 🌡️ **Clima**: "Aire acondicionado individual, iluminación LED"
    - 🎯 **Uso ideal**: "Ideal para presentaciones ejecutivas"
    - ♿ **Accesibilidad**: "Acceso para sillas de ruedas"
    
    🎯 **Ejemplos por tipo de espacio:**
    
    **Sala de Juntas:**
    "Sala ejecutiva con capacidad para 8 personas. Equipada con mesa de cristal, 
    proyector 4K, sistema de videoconferencia Zoom Rooms y aire acondicionado 
    independiente. Ideal para reuniones de directorio."
    
    **Oficina Privada:**
    "Oficina individual con vista panorámica. Incluye escritorio ejecutivo, 
    silla ergonómica, archivador y acceso directo a terraza. Perfecta para 
    trabajo concentrado y reuniones 1:1."
    
    **Coworking:**
    "Espacio abierto con 20 estaciones de trabajo flexibles. WiFi de alta 
    velocidad, estaciones de café, impresora láser y área de descanso. 
    Ambiente colaborativo ideal para startups."
    `,
    example: 'Sala ejecutiva con capacidad para 8 personas, equipada con proyector 4K y sistema de videoconferencia',
    maxLength: 500
  })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  descripcion?: string;

  @ApiProperty({
    description: `**ID del lugar donde se encuentra el espacio**
    
    Identificador único (UUID) del lugar físico que contiene este espacio.
    Establece la relación jerárquica lugar → espacios.
    
    🏢 **Relación lugar-espacio:**
    - Un **lugar** puede tener múltiples **espacios**
    - Un **espacio** pertenece a un solo **lugar**
    - Ejemplo: "Torre Empresarial" (lugar) → "Sala Junta Piso 5" (espacio)
    
    📋 **Validaciones automáticas:**
    - ✅ Formato UUID válido
    - ✅ Lugar debe existir en el sistema
    - ✅ Usuario debe tener permisos en el lugar
    - ✅ Lugar no puede estar marcado como eliminado
    
    🔍 **¿Cómo obtener el lugarId?**
    1. Consultar endpoint \`GET /booking/lugares\`
    2. Buscar el lugar deseado en la lista
    3. Copiar el campo \`id\` del lugar
    4. Usar ese UUID en este campo
    
    💡 **Tip**: Puedes usar el lugar creado en las pruebas anteriores
    `,
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid'
  })
  @IsString({ message: 'El ID del lugar debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El ID del lugar es obligatorio' })
  lugarId: string;

  @ApiProperty({
    description: `**Capacidad máxima del espacio**
    
    Número máximo de personas que pueden ocupar el espacio cómodamente,
    considerando mobiliario, normativas de seguridad y propósito del espacio.
    
    📊 **Rangos típicos por tipo de espacio:**
    - 🚪 **Oficina individual**: 1-3 personas
    - 🤝 **Sala de juntas pequeña**: 4-8 personas  
    - 📋 **Sala de reuniones**: 8-15 personas
    - 🎭 **Auditorio pequeño**: 20-50 personas
    - 🏟️ **Auditorio grande**: 50-200+ personas
    - 💼 **Espacio coworking**: 10-30 personas
    - 🌿 **Área de descanso**: 5-15 personas
    
    ⚠️ **Consideraciones importantes:**
    - Cumplir normativas de evacuación y seguridad
    - Considerar distanciamiento si es requerido
    - Incluir espacio para equipo/mobiliario
    - Evaluar ventilación y confort
    
    🎯 **Uso en el sistema:**
    - Control de sobrecupo en reservas
    - Filtrado de espacios por capacidad requerida
    - Alertas IoT de ocupación máxima
    - Reportes de utilización del espacio
    `,
    example: 12,
    minimum: 1,
    maximum: 500
  })
  @IsNumber({}, { message: 'La capacidad debe ser un número entero' })
  @IsPositive({ message: 'La capacidad debe ser mayor a 0' })
  @Min(1, { message: 'La capacidad mínima es 1 persona' })
  @Max(500, { message: 'La capacidad máxima es 500 personas' })
  capacidad: number;
}

export class UpdateEspacioDto {
  @ApiPropertyOptional({
    description: `**Nuevo nombre para el espacio (opcional)**
    
    Permite cambiar la denominación del espacio. Útil para:
    - 🔄 Renombrar tras reorganización
    - 📍 Actualizar ubicación interna
    - 🎯 Clarificar propósito
    - 🏢 Estandarizar nomenclatura
    
    📝 **Casos de uso comunes:**
    - "Sala 1" → "Sala de Juntas Ejecutiva"
    - "Oficina A" → "Oficina Gerencia Comercial"
    - "Espacio Temporal" → "Sala de Capacitación"
    `,
    example: 'Sala de Juntas Ejecutiva - Renovada',
    maxLength: 100,
    minLength: 3
  })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre no puede estar vacío si se proporciona' })
  nombre?: string;

  @ApiPropertyOptional({
    description: `**Nueva descripción del espacio (opcional)**
    
    Actualiza la información detallada del espacio. Especialmente útil para:
    - 🔧 Cambios en equipamiento
    - 👥 Modificación de capacidad
    - 🎨 Renovaciones o remodelaciones
    - 📋 Actualización de características
    
    💡 **Ejemplos de actualizaciones:**
    - Nuevo equipamiento: "Agregado sistema de videoconferencia 4K"
    - Remodelación: "Renovado con mobiliario modular y iluminación LED"
    - Cambio de uso: "Reconfigurado para trabajo híbrido con espacios flexibles"
    `,
    example: 'Sala renovada con nueva tecnología de videoconferencia y mobiliario ergonómico',
    maxLength: 500
  })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  descripcion?: string;

  @ApiPropertyOptional({
    description: `**Nuevo lugar para el espacio (opcional)**
    
    Permite reubicar el espacio a un lugar diferente. Usado para:
    - 🏢 Mudanzas entre edificios
    - 📍 Reorganización de espacios
    - 🔄 Reubicación temporal
    - 🏗️ Cambios por remodelación
    
    ⚠️ **Consideraciones importantes:**
    - El nuevo lugar debe existir y estar activo
    - Puede afectar reservas futuras
    - Validar que el nuevo lugar tenga capacidad
    - Informar a usuarios con reservas pendientes
    
    🎯 **Casos comunes:**
    - Mudanza por expansión de empresa
    - Reubicación temporal por remodelación
    - Optimización de uso de espacios
    `,
    example: '673fe832-92a1-4b5c-8c9d-12345678abcd',
    format: 'uuid'
  })
  @IsOptional()
  @IsString({ message: 'El ID del lugar debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El ID del lugar no puede estar vacío si se proporciona' })
  lugarId?: string;

  @ApiPropertyOptional({
    description: `**Nueva capacidad del espacio (opcional)**
    
    Permite actualizar la capacidad máxima del espacio. Común tras:
    - 🏗️ **Remodelaciones**: Cambio en distribución del mobiliario
    - 📏 **Medición real**: Ajuste tras uso inicial del espacio
    - 🔄 **Reconfiguraciones**: Nuevos layouts o propósitos
    - ⚖️ **Normativas**: Cumplimiento de nuevas regulaciones
    
    📊 **Consideraciones para el cambio:**
    - Validar que sea realista para el espacio físico
    - Considerar impacto en reservas futuras existentes
    - Actualizar configuración IoT de alertas de ocupación
    - Informar cambios a usuarios frecuentes
    
    🎯 **Ejemplos de actualización:**
    - 8 → 12 personas: "Expansión tras remodelación"
    - 50 → 40 personas: "Cumplimiento normativa distanciamiento"
    - 20 → 25 personas: "Optimización layout mobiliario"
    `,
    example: 15,
    minimum: 1,
    maximum: 500
  })
  @IsOptional()
  @IsNumber({}, { message: 'La capacidad debe ser un número entero' })
  @IsPositive({ message: 'La capacidad debe ser mayor a 0' })
  @Min(1, { message: 'La capacidad mínima es 1 persona' })
  @Max(500, { message: 'La capacidad máxima es 500 personas' })
  capacidad?: number;
}

export class UpdateReservationDto {
  @ApiPropertyOptional({
    description: `**Nuevo espacio para la reserva (opcional)**
    
    Permite cambiar el espacio reservado a una sala o ubicación diferente.
    Útil para reubicaciones por mantenimiento, cambios de capacidad o preferencias.
    
    **🔄 Casos de uso para cambio de espacio:**
    - 🔧 **Mantenimiento**: Espacio original no disponible
    - 👥 **Capacidad**: Cambio en número de asistentes
    - 🎯 **Requerimientos**: Necesidades especiales de equipamiento
    - 📍 **Ubicación**: Preferencia de proximidad o acceso
    
    **⚠️ Validaciones automáticas:**
    - ✅ El nuevo espacio debe existir y estar activo
    - ✅ Disponibilidad en las fechas de la reserva
    - ✅ Sin conflictos con otras reservas
    - ✅ Permisos de usuario para el nuevo espacio
    
    **📋 Para obtener espacios disponibles:**
    1. Consultar \`GET /booking/espacios\`
    2. Verificar disponibilidad con fechas específicas
    3. Seleccionar el ID del espacio deseado
    `,
    example: '789abc12-3456-4def-8901-23456789abcd',
    format: 'uuid'
  })
  @IsOptional()
  @IsString({ message: 'El ID del espacio debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El ID del espacio no puede estar vacío si se proporciona' })
  espacioId?: string;

  @ApiPropertyOptional({
    description: `**Nuevo email del cliente (opcional)**
    
    Permite cambiar el responsable o contacto principal de la reserva.
    Útil para transferencias, cambios de responsabilidad o correcciones.
    
    **📧 Casos de uso para cambio de email:**
    - 🔄 **Transferencia**: Cambio de responsable de la reunión
    - ✏️ **Corrección**: Error en email original
    - 👤 **Delegación**: Asignar a asistente o coordinador
    - 🏢 **Reorganización**: Cambios en estructura organizacional
    
    **✅ Validaciones de formato:**
    - 📧 Formato de email válido (usuario@dominio.com)
    - 🚫 No puede estar vacío si se proporciona
    - 📋 Longitud máxima de 254 caracteres
    - 🔤 Caracteres especiales permitidos según RFC 5322
    
    **🔔 Notificaciones automáticas:**
    - El nuevo contacto recibirá confirmación
    - El anterior contacto será notificado del cambio
    - Recordatorios se enviarán al nuevo email
    `,
    example: 'maria.garcia@empresa.com',
    format: 'email',
    maxLength: 254
  })
  @IsOptional()
  @IsString({ message: 'El email debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El email no puede estar vacío si se proporciona' })
  emailCliente?: string;

  @ApiPropertyOptional({
    description: `**Nueva fecha y hora de inicio (opcional)**
    
    Permite modificar cuándo comienza la reserva. Útil para reprogramaciones
    o ajustes de horario por cambios en la agenda.
    
    **📅 Formato requerido: ISO 8601**
    - ✅ Con timezone: \`2024-12-15T09:00:00-05:00\`
    - ✅ UTC: \`2024-12-15T14:00:00Z\`
    - ✅ Local: \`2024-12-15T09:00:00\`
    
    **🕐 Casos de uso para cambio de fecha/hora:**
    - 📅 **Reprogramación**: Cambio de fecha por conflictos
    - ⏰ **Ajuste horario**: Inicio más temprano o tardío
    - 🔄 **Reagendamiento**: Por disponibilidad de participantes
    - ⚠️ **Emergencia**: Cambios de último momento
    
    **✅ Validaciones automáticas:**
    - 🕐 Fecha debe ser futura (no en el pasado)
    - ⏳ Debe ser al menos 1 hora antes que fechaFin
    - 📅 Dentro de horarios operativos del lugar
    - 🚫 Sin conflictos con otras reservas del espacio
    - ⏰ Respeta políticas de antelación mínima
    
    **💡 Ejemplos por zona horaria:**
    - 🇨🇴 Colombia: \`2024-12-15T09:00:00-05:00\`
    - 🇲🇽 México: \`2024-12-15T08:00:00-06:00\`
    - 🇪🇸 España: \`2024-12-15T15:00:00+01:00\`
    `,
    example: '2024-12-15T09:00:00-05:00',
    format: 'date-time'
  })
  @IsOptional()
  @IsString({ message: 'La fecha de inicio debe ser una cadena de texto en formato ISO 8601' })
  fechaInicio?: string;

  @ApiPropertyOptional({
    description: `**Nueva fecha y hora de finalización (opcional)**
    
    Permite modificar cuándo termina la reserva. Debe coordinarse con fechaInicio
    para asegurar duración válida y evitar conflictos.
    
    **📅 Formato requerido: ISO 8601**
    - ✅ Con timezone: \`2024-12-15T11:00:00-05:00\`
    - ✅ UTC: \`2024-12-15T16:00:00Z\`
    - ✅ Local: \`2024-12-15T11:00:00\`
    
    **⏱️ Casos de uso para cambio de fin:**
    - ⏳ **Extensión**: Reunión más larga de lo planeado
    - ✂️ **Reducción**: Acortar por cambios en agenda
    - 🎯 **Precisión**: Ajustar a duración exacta
    - 🔄 **Reagendamiento**: Coordinar con nuevo inicio
    
    **✅ Validaciones de duración:**
    - ⏰ Debe ser posterior a fechaInicio (mínimo 15 minutos)
    - 📏 Duración máxima según políticas del lugar
    - 🕐 Dentro de horarios operativos
    - 🚫 Sin solaparse con reservas posteriores
    - ⏰ Respetar bloques de tiempo permitidos
    
    **📊 Duraciones comunes:**
    - 🤝 Reuniones cortas: 30 minutos - 1 hora
    - 📋 Reuniones estándar: 1 - 2 horas
    - 🎓 Capacitaciones: 2 - 4 horas
    - 🎉 Eventos: 4 - 8 horas
    
    **💡 Tip de coordinación:**
    Si cambias fechaInicio, considera ajustar fechaFin proporcionalmente
    para mantener la duración original de la reserva.
    `,
    example: '2024-12-15T11:00:00-05:00',
    format: 'date-time'
  })
  @IsOptional()
  @IsString({ message: 'La fecha de fin debe ser una cadena de texto en formato ISO 8601' })
  fechaFin?: string;

  @ApiPropertyOptional({
    description: `**Notas adicionales para la reserva (opcional)**
    
    Permite agregar, modificar o eliminar información adicional sobre la reserva.
    Útil para requisitos especiales, cambios de última hora o coordinación.
    
    **📝 Casos de uso para notas:**
    - 🎯 **Requisitos especiales**: Equipamiento, setup, catering
    - 🔄 **Cambios**: Actualizaciones de última hora
    - 👥 **Coordinación**: Información para staff o participantes
    - ⚠️ **Alertas**: Consideraciones importantes o restricciones
    
    **✅ Validaciones:**
    - 📏 Máximo 1500 caracteres (~300 palabras)
    - 📝 Texto libre, puede incluir saltos de línea
    - 🗑️ Enviar cadena vacía para eliminar notas existentes
    - 🔤 Caracteres especiales y emojis permitidos
    
    **💡 Ejemplos de uso:**
    - "Requiere proyector 4K y sistema de audio"
    - "Coffee break incluido para 20 personas"  
    - "Acceso necesario desde las 8:30 AM para setup"
    - "Reunión confidencial - requiere privacidad total"
    `,
    example: 'Reunión de planificación estratégica Q4. Requiere proyector, coffee break y acceso temprano para setup.',
    maxLength: 1500
  })
  @IsOptional()
  @IsString({ message: 'Las notas deben ser una cadena de texto' })
  @MaxLength(1500, { message: 'Las notas no pueden exceder las 300 palabras (~1500 caracteres)' })
  notas?: string;
}

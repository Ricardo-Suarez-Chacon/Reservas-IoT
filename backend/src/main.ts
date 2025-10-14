import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ApiKeyGuard } from './shared/infrastructure/auth/guards/api-key.guard';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 🌐 Habilitar CORS para permitir requests desde el frontend
  app.enableCors({
    origin: [
      'http://localhost',           // Frontend en producción (Docker)
      'http://localhost:5173',      // Frontend en desarrollo (Vite)
      'http://localhost:3000',      // Swagger docs
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-KEY'],
    credentials: true,
  });

  // Obtener servicios del contexto de la aplicación
  const configService = app.get(ConfigService);
  const reflector = app.get(Reflector);

  // 🎯 Configurar ValidationPipe global para validación de DTOs
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,          // Solo permite propiedades definidas en el DTO
    forbidNonWhitelisted: true, // Rechaza propiedades no definidas
    transform: true,          // Transforma tipos automáticamente
  }));

  // 🎯 Aplicar el ApiKeyGuard globalmente
  // Esto asegura que CADA controlador y ruta esté protegido por el Guard
  app.useGlobalGuards(new ApiKeyGuard(configService, reflector));

  // Configuración de Swagger/OpenAPI
  const config = new DocumentBuilder()
    .setTitle('🏢 API de Reservas IoT')
    .setDescription(`
    **Sistema integral de gestión de reservas con IoT para espacios corporativos**
    
    Esta API proporciona funcionalidades completas para la gestión de lugares, espacios y reservas,
    integrado con dispositivos IoT para monitoreo y automatización en tiempo real.
    
    ## 🚀 **Características principales**
    
    ### 📍 **Gestión de Lugares**
    - ✅ CRUD completo de ubicaciones físicas
    - 🌍 Soporte para coordenadas GPS y mapas
    - 🏢 Clasificación por tipos de edificación
    - 🔍 Búsqueda y filtrado avanzado
    
    ### 🏠 **Administración de Espacios**  
    - 📝 Creación y gestión de espacios reservables
    - 📊 Capacidades y características detalladas
    - 🔗 Vinculación con lugares y dispositivos IoT
    
    ### 📅 **Sistema de Reservas**
    - 🕐 Reservas con control de disponibilidad
    - 👥 Gestión de usuarios y permisos
    - 📧 Notificaciones automáticas
    - 📈 Reportes y estadísticas
    
    ### 🌐 **Integración IoT**
    - 📡 Sensores de ocupación en tiempo real
    - 🌡️ Monitoreo ambiental (temperatura, humedad)
    - 🔌 Control de dispositivos automático
    - 📊 Dashboard de telemetría
    
    ## 🔐 **Autenticación**
    
    Todos los endpoints requieren autenticación mediante **API Key** en el header:
    \`\`\`
    X-API-KEY: tu-api-key-aqui
    \`\`\`
    
    ## 📚 **Documentación técnica**
    
    - **Validación**: Todos los campos son validados automáticamente
    - **Transformación**: Conversión automática de tipos (ej: strings a números)
    - **Errores**: Respuestas detalladas con códigos HTTP estándar
    - **Ejemplos**: Cada endpoint incluye ejemplos prácticos
    
    ## 🛠️ **Stack tecnológico**
    
    - **Backend**: NestJS + TypeScript
    - **Base de datos**: PostgreSQL
    - **IoT**: MQTT + Mosquitto broker
    - **Documentación**: OpenAPI 3.0 + Swagger UI
    - **Contenedores**: Docker + Docker Compose
    
    ---
    
    💡 **Consejo**: Usa el botón "Try it out" en cada endpoint para probar la API directamente desde esta interfaz.
    `)
    .setVersion('1.0.0')
    .addTag('lugares', '📍 Gestión de lugares y ubicaciones físicas')
    .addTag('espacios', '🏠 Administración de espacios reservables') 
    .addTag('reservas', '📅 Sistema de reservas y calendarios')
    .addTag('iot', '🌐 Dispositivos IoT y telemetría')
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-KEY',
        in: 'header',
        description: '🔑 **Clave de API requerida para autenticación**'
      },
      'X-API-KEY'
    )
    .addServer('http://localhost:3000', '🔧 Servidor de desarrollo')
    .addServer('https://api.reservas-iot.com', '🌐 Servidor de producción')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = configService.get<number>('PORT') || 3000;
  await app.listen(port);
}
bootstrap();

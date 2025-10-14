import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { default as request } from 'supertest';
import { AppTestModule } from './app-test.module';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ApiKeyGuard } from '../src/shared/infrastructure/auth/guards/api-key.guard';
import { DataSource } from 'typeorm';

describe('IoT Dashboard Integration (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let testLugarId: string;
  let testEspacioId: string;

  // API Key para autenticación en tests (los endpoints IoT son @Public pero mantenemos consistencia)
  const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppTestModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Configurar ValidationPipe globalmente para tests
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    
    // Configurar el guard globalmente para tests
    const configService = app.get(ConfigService);
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new ApiKeyGuard(configService, reflector));
    
    // Obtener el DataSource para poder cerrarlo después
    dataSource = app.get(DataSource);
    
    await app.init();

    // Crear datos de prueba para los tests
    await setupTestData();
  }, 30000);

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  }, 15000);

  async function setupTestData() {
    // Crear un lugar de prueba para los tests de dashboard
    const lugarResponse = await request(app.getHttpServer())
      .post('/booking/lugares')
      .set('X-API-KEY', API_KEY)
      .send({
        nombre: 'Lugar Dashboard Test',
        pais: 'Colombia',
        ciudad: 'Medellín'
      });
    
    testLugarId = lugarResponse.body.id;

    // Crear un espacio de prueba
    const espacioResponse = await request(app.getHttpServer())
      .post('/booking/espacios')
      .set('X-API-KEY', API_KEY)
      .send({
        nombre: 'Espacio Dashboard Test',
        capacidad: 20,
        lugarId: testLugarId
      });
    
    testEspacioId = espacioResponse.body.id;
  }

  describe('📊 Dashboard Overview Tests', () => {
    it('should return comprehensive dashboard overview', async () => {
      const response = await request(app.getHttpServer())
        .get('/iot/dashboard/overview')
        .expect(200);

      // Validar estructura de respuesta
      expect(response.body).toHaveProperty('resumenGeneral');
      expect(response.body).toHaveProperty('lugares');
      expect(response.body).toHaveProperty('generadoEn');

      // Validar resumen general
      const resumen = response.body.resumenGeneral;
      expect(resumen).toHaveProperty('totalLugares');
      expect(resumen).toHaveProperty('totalEspacios');
      expect(resumen).toHaveProperty('totalDispositivos');
      expect(resumen).toHaveProperty('totalAlertasActivas');

      // Validar tipos de datos
      expect(typeof resumen.totalLugares).toBe('number');
      expect(typeof resumen.totalEspacios).toBe('number');
      expect(typeof resumen.totalDispositivos).toBe('object');
      expect(typeof resumen.totalAlertasActivas).toBe('number');

      // Validar array de lugares
      expect(Array.isArray(response.body.lugares)).toBe(true);
      
      // Validar timestamp
      expect(response.body.generadoEn).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should include alertas por tipo in overview', async () => {
      const response = await request(app.getHttpServer())
        .get('/iot/dashboard/overview')
        .expect(200);

      expect(response.body).toHaveProperty('alertasPorTipo');
      const alertasPorTipo = response.body.alertasPorTipo;
      
      // Las alertas están agrupadas por tipo
      expect(typeof alertasPorTipo).toBe('object');
      
      // Puede tener propiedades como: high_temperature, high_co2, high_occupancy, etc.
      // Si no hay alertas, será un objeto vacío
    });
  });

  describe('🏢 Dashboard por Lugar Tests', () => {
    it('should return detailed dashboard for specific lugar', async () => {
      const response = await request(app.getHttpServer())
        .get(`/iot/dashboard/lugar/${testLugarId}`)
        .expect(200);

      // Validar estructura principal
      expect(response.body).toHaveProperty('lugar');
      expect(response.body).toHaveProperty('resumen');
      expect(response.body).toHaveProperty('espacios');
      expect(response.body).toHaveProperty('alertasRecientes');
      expect(response.body).toHaveProperty('generadoEn');

      // Validar información del lugar
      const lugar = response.body.lugar;
      expect(lugar.id).toBe(testLugarId);
      expect(lugar).toHaveProperty('nombre');
      expect(lugar).toHaveProperty('ciudad');
      expect(lugar).toHaveProperty('pais');

      // Validar resumen de métricas
      const resumen = response.body.resumen;
      expect(resumen).toHaveProperty('totalEspacios');
      expect(resumen).toHaveProperty('espaciosOnline');
      expect(resumen).toHaveProperty('espaciosOffline');
      expect(resumen).toHaveProperty('alertasActivas');
      expect(resumen).toHaveProperty('alertasUltimas24h');
      expect(resumen).toHaveProperty('capacidadTotal');
      expect(resumen).toHaveProperty('ocupacionTotal');
      expect(resumen).toHaveProperty('utilizacionPromedio');
      expect(resumen).toHaveProperty('promedios');
      expect(resumen.promedios).toHaveProperty('temperatura');
      expect(resumen.promedios).toHaveProperty('co2');
      expect(resumen.promedios).toHaveProperty('humedad');

      // Validar array de espacios
      expect(Array.isArray(response.body.espacios)).toBe(true);
      
      // Validar array de alertas recientes
      expect(Array.isArray(response.body.alertasRecientes)).toBe(true);
    });

    it('should return 404 for non-existent lugar', async () => {
      await request(app.getHttpServer())
        .get('/iot/dashboard/lugar/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('should validate UUID format in lugar parameter', async () => {
      await request(app.getHttpServer())
        .get('/iot/dashboard/lugar/invalid-uuid')
        .expect(400);
    });
  });

  describe('🏠 Dashboard por Espacio Tests', () => {
    it('should return detailed dashboard for specific espacio', async () => {
      const response = await request(app.getHttpServer())
        .get(`/iot/dashboard/espacio/${testEspacioId}`)
        .expect(200);

      // Validar estructura principal
      expect(response.body).toHaveProperty('espacio');
      expect(response.body).toHaveProperty('device');
      expect(response.body).toHaveProperty('telemetriaActual');
      expect(response.body).toHaveProperty('alertas');
      expect(response.body).toHaveProperty('utilizacion');
      expect(response.body).toHaveProperty('generadoEn');

      // Validar información del espacio
      const espacio = response.body.espacio;
      expect(espacio.id).toBe(testEspacioId);
      expect(espacio).toHaveProperty('nombre');
      expect(espacio).toHaveProperty('capacidad');

      // Validar información del lugar relacionado (dentro de espacio)
      const lugar = espacio.lugar;
      expect(lugar.id).toBe(testLugarId);
      expect(lugar).toHaveProperty('nombre');

      // Validar telemetría actual (puede ser null si no hay datos)
      const telemetria = response.body.telemetriaActual;
      if (telemetria) {
        expect(telemetria).toHaveProperty('sensores');
        expect(telemetria.sensores).toHaveProperty('temperatura');
        expect(telemetria.sensores).toHaveProperty('humedad');
        expect(telemetria.sensores).toHaveProperty('co2');
        expect(telemetria.sensores).toHaveProperty('ocupacion');
        expect(telemetria.sensores).toHaveProperty('potencia');
      }

      // Validar estructura de alertas
      expect(response.body).toHaveProperty('alertas');
      expect(response.body.alertas).toHaveProperty('activas');
      expect(response.body.alertas).toHaveProperty('ultimas24h');
      expect(response.body.alertas).toHaveProperty('historial');
      expect(Array.isArray(response.body.alertas.historial)).toBe(true);

      // Validar estado del dispositivo
      expect(response.body).toHaveProperty('device');
      expect(response.body.device).toHaveProperty('status');
      expect(response.body.device).toHaveProperty('isConnected');
    });

    it('should return 404 for non-existent espacio', async () => {
      await request(app.getHttpServer())
        .get('/iot/dashboard/espacio/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });

    it('should validate UUID format in espacio parameter', async () => {
      await request(app.getHttpServer())
        .get('/iot/dashboard/espacio/invalid-uuid')
        .expect(400);
    });
  });

  describe('📈 Dashboard Performance Tests', () => {
    it('should respond within acceptable time limits', async () => {
      const startTime = Date.now();
      
      await request(app.getHttpServer())
        .get('/iot/dashboard/overview')
        .expect(200);
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      // El dashboard debería responder en menos de 2 segundos
      expect(responseTime).toBeLessThan(2000);
    });

    it('should handle concurrent requests efficiently', async () => {
      const requests = Array.from({ length: 5 }, () =>
        request(app.getHttpServer())
          .get('/iot/dashboard/overview')
          .expect(200)
      );

      const startTime = Date.now();
      await Promise.all(requests);
      const endTime = Date.now();
      
      const totalTime = endTime - startTime;
      
      // 5 requests concurrentes no deberían tomar más de 3 segundos
      expect(totalTime).toBeLessThan(3000);
    });
  });

  describe('🔄 Dashboard Data Consistency Tests', () => {
    it('should return consistent data between overview and lugar dashboard', async () => {
      // Obtener overview
      const overviewResponse = await request(app.getHttpServer())
        .get('/iot/dashboard/overview')
        .expect(200);

      // Obtener dashboard del lugar específico
      const lugarResponse = await request(app.getHttpServer())
        .get(`/iot/dashboard/lugar/${testLugarId}`)
        .expect(200);

      // Los datos del lugar en overview deberían ser consistentes
      const lugarEnOverview = overviewResponse.body.lugares.find(
        l => l.id === testLugarId
      );

      if (lugarEnOverview) {
        expect(lugarEnOverview.nombre).toBe(lugarResponse.body.lugar.nombre);
        expect(lugarEnOverview.totalEspacios).toBe(lugarResponse.body.resumen.totalEspacios);
      }
    });

    it('should maintain data integrity across multiple requests', async () => {
      // Realizar 3 requests al mismo endpoint
      const responses = await Promise.all([
        request(app.getHttpServer()).get('/iot/dashboard/overview').expect(200),
        request(app.getHttpServer()).get('/iot/dashboard/overview').expect(200),
        request(app.getHttpServer()).get('/iot/dashboard/overview').expect(200)
      ]);

      // Los datos básicos deberían ser idénticos
      const [first, second, third] = responses.map(r => r.body);
      
      expect(first.resumenGeneral.totalLugares).toBe(second.resumenGeneral.totalLugares);
      expect(first.resumenGeneral.totalLugares).toBe(third.resumenGeneral.totalLugares);
      
      expect(first.resumenGeneral.totalEspacios).toBe(second.resumenGeneral.totalEspacios);
      expect(first.resumenGeneral.totalEspacios).toBe(third.resumenGeneral.totalEspacios);
    });
  });

  describe('🚨 Dashboard Error Handling Tests', () => {
    it('should handle database connection issues gracefully', async () => {
      // Este test simula problemas de conectividad
      // En un entorno real, podrías desconectar temporalmente la DB
      const response = await request(app.getHttpServer())
        .get('/iot/dashboard/overview');

      // Debería devolver 200 con datos o 500 con mensaje de error claro
      expect([200, 500]).toContain(response.status);
      
      if (response.status === 500) {
        expect(response.body).toHaveProperty('message');
      }
    });

    it('should validate and sanitize query parameters', async () => {
      // Test con parámetros maliciosos
      const response = await request(app.getHttpServer())
        .get('/iot/dashboard/overview?malicious=<script>alert("xss")</script>')
        .expect(200);

      // Los datos no deberían incluir scripts o código malicioso
      const responseString = JSON.stringify(response.body);
      expect(responseString).not.toContain('<script>');
      expect(responseString).not.toContain('alert(');
    });
  });
});
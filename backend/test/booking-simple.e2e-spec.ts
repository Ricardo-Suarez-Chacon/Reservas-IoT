import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { default as request } from 'supertest';
import { AppTestModule } from './app-test.module';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ApiKeyGuard } from '../src/shared/infrastructure/auth/guards/api-key.guard';
import { DataSource } from 'typeorm';

describe('Booking Module Integration (e2e)', () => {
  let app: INestApplication;
  let createdLugarId: string;
  let createdEspacioId: string;
  let dataSource: DataSource;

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
  }, 30000); // Timeout aumentado a 30 segundos

  afterAll(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
    if (app) {
      // Cerrar la aplicación y todas sus conexiones
      await app.close();
    }
  }, 15000); // Timeout para cerrar la aplicación

  describe('🏢 Lugares Integration Tests', () => {
    it('should create a new lugar', async () => {
      const lugarData = {
        nombre: 'Torre Test E2E',
        pais: 'Colombia',
        ciudad: 'Bogotá'
      };

      const response = await request(app.getHttpServer())
        .post('/booking/lugares')
        .set('X-API-KEY', API_KEY)
        .send(lugarData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nombre).toBe(lugarData.nombre);
      createdLugarId = response.body.id;
    });

    it('should get all lugares', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/lugares')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      // Verificar nueva estructura de respuesta
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should get lugar by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/booking/lugares/${createdLugarId}`)
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body.id).toBe(createdLugarId);
    });
  });

  describe('🏠 Espacios Integration Tests', () => {
    it('should create a new espacio', async () => {
      const espacioData = {
        nombre: 'Sala Test E2E',
        capacidad: 10,
        lugarId: createdLugarId
      };

      const response = await request(app.getHttpServer())
        .post('/booking/espacios')
        .set('X-API-KEY', API_KEY)
        .send(espacioData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nombre).toBe(espacioData.nombre);
      createdEspacioId = response.body.id;
    });

    it('should get all espacios', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/espacios')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body).toHaveProperty('filters');
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('📅 Reservas Integration Tests', () => {
    it('should get all reservas', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body).toHaveProperty('reservas');
      expect(Array.isArray(response.body.reservas)).toBe(true);
    });

    it('should create a new reserva', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(14, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(15, 0, 0, 0);

      // Usar un email único para evitar el límite de 3 reservas por semana
      const uniqueEmail = `e2e-test-${Date.now()}@example.com`;

      const reservaData = {
        espacioId: createdEspacioId,
        emailCliente: uniqueEmail,
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString()
      };

      const response = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData);

      // Imprimir el error para debugging
      if (response.status !== 201) {
        console.log('Error response:', response.status, response.body);
      }

      expect(response.status).toBe(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.emailCliente).toBe(reservaData.emailCliente);
    });
  });

  describe('🔒 Authentication Integration Tests', () => {
    it('should reject requests without API key', async () => {
      await request(app.getHttpServer())
        .get('/booking/lugares')
        .expect(401);
    });

    it('should reject requests with invalid API key', async () => {
      await request(app.getHttpServer())
        .get('/booking/lugares')
        .set('X-API-KEY', 'invalid-key')
        .expect(401);
    });
  });

  describe('❌ Error Handling Integration Tests', () => {
    it('should return 404 for non-existent lugar', async () => {
      await request(app.getHttpServer())
        .get('/booking/lugares/00000000-0000-0000-0000-000000000000')
        .set('X-API-KEY', API_KEY)
        .expect(404);
    });

    it('should return 400 for invalid lugar data', async () => {
      await request(app.getHttpServer())
        .post('/booking/lugares')
        .set('X-API-KEY', API_KEY)
        .send({ 
          nombre: '', // Nombre vacío - debería generar error de validación
          pais: '',   // País vacío - debería generar error de validación
          ciudad: ''  // Ciudad vacía - debería generar error de validación
        })
        .expect(400);
    });

    it('should return 400 for espacio with invalid lugarId', async () => {
      await request(app.getHttpServer())
        .post('/booking/espacios')
        .set('X-API-KEY', API_KEY)
        .send({
          nombre: 'Sala Test',
          capacidad: 10,
          lugarId: '00000000-0000-0000-0000-000000000000'
        })
        .expect(404); // Lugar no encontrado
    });
  });
});
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { default as request } from 'supertest';
import { BookingModule } from '../src/booking/booking.module';
import { AuthModule } from '../src/shared/infrastructure/auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { AppTestModule } from './app-test.module';

describe('Booking Module Integration (e2e)', () => {
  let app: INestApplication;
  let createdLugarId: string;
  let createdEspacioId: string;
  let createdReservaId: string;

  const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppTestModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Aplicar ValidationPipe como en la aplicación real
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    
    // No aplicar global prefix ya que los controladores ya tienen booking/
    
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('🏢 Lugares CRUD Integration', () => {
    it('should create a new lugar', async () => {
      const lugarData = {
        nombre: 'Torre Empresarial Test',
        pais: 'Colombia',
        ciudad: 'Bogotá',
        tipoEdificacion: 'Edificio',
        ubicacion: {
          lat: 4.6097,
          lon: -74.0817
        }
      };

      const response = await request(app.getHttpServer())
        .post('/booking/lugares')
        .set('X-API-KEY', API_KEY)
        .send(lugarData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nombre).toBe(lugarData.nombre);
      expect(response.body.pais).toBe(lugarData.pais);
      expect(response.body.ciudad).toBe(lugarData.ciudad);

      createdLugarId = response.body.id;
    });

    it('should get all lugares with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/lugares?page=1&per_page=10')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      // Verificar nueva estructura de respuesta
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('executionTimeMs');
      
      // Verificar que data es un array
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      
      // Verificar metadatos de paginación
      expect(response.body.pagination).toHaveProperty('total');
      expect(response.body.pagination).toHaveProperty('currentPage');
      expect(response.body.pagination).toHaveProperty('perPage');
    });

    it('should get lugar by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/booking/lugares/${createdLugarId}`)
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body.id).toBe(createdLugarId);
      expect(response.body.nombre).toBe('Torre Empresarial Test');
    });

    it('should update lugar', async () => {
      const updateData = {
        nombre: 'Torre Empresarial Test - Actualizada'
      };

      const response = await request(app.getHttpServer())
        .put(`/booking/lugares/${createdLugarId}`)
        .set('X-API-KEY', API_KEY)
        .send(updateData)
        .expect(200);

      expect(response.body.nombre).toBe(updateData.nombre);
    });
  });

  describe('🏠 Espacios CRUD Integration', () => {
    it('should create a new espacio', async () => {
      const espacioData = {
        nombre: 'Sala de Juntas Test',
        descripcion: 'Sala de juntas para testing de integración',
        capacidad: 12,
        lugarId: createdLugarId
      };

      const response = await request(app.getHttpServer())
        .post('/booking/espacios')
        .set('X-API-KEY', API_KEY)
        .send(espacioData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.nombre).toBe(espacioData.nombre);
      expect(response.body.capacidad).toBe(espacioData.capacidad);
      expect(response.body.lugarId).toBe(createdLugarId);

      createdEspacioId = response.body.id;
    });

    it('should get all espacios with lugar relationship', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/espacios')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body).toHaveProperty('filters');
      expect(response.body.data.length).toBeGreaterThan(0);
      
      // Verificar que existe al menos un espacio (puede ser del seed o del test)
      const espacios = response.body.data;
      expect(Array.isArray(espacios)).toBe(true);
      
      // Si el espacio creado en el test está presente, verificar la relación
      const espacioCreado = espacios.find(e => e.id === createdEspacioId);
      if (espacioCreado) {
        expect(espacioCreado).toHaveProperty('lugar');
        expect(espacioCreado.lugar.id).toBe(createdLugarId);
      } else {
        // Si no está el espacio del test, al menos verificar que hay espacios con relaciones
        const espacioConLugar = espacios.find(e => e.lugar);
        expect(espacioConLugar).toBeDefined();
        expect(espacioConLugar).toHaveProperty('lugar');
      }
    });

    it('should update espacio', async () => {
      const updateData = {
        descripcion: 'Sala de juntas actualizada con nueva tecnología',
        capacidad: 15
      };

      const response = await request(app.getHttpServer())
        .put(`/booking/espacios/${createdEspacioId}`)
        .set('X-API-KEY', API_KEY)
        .send(updateData)
        .expect(200);

      expect(response.body.descripcion).toBe(updateData.descripcion);
      expect(response.body.capacidad).toBe(updateData.capacidad);
    });
  });

  describe('📅 Reservas CRUD Integration', () => {
    it('should create a new reserva', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(11, 0, 0, 0);

      const reservaData = {
        espacioId: createdEspacioId,
        emailCliente: 'test@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString()
      };

      const response = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.emailCliente).toBe(reservaData.emailCliente);
      expect(response.body.espacioId).toBe(createdEspacioId);

      createdReservaId = response.body.id;
    });

    it('should prevent conflicting reservations', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 30, 0, 0); // Conflicto con la reserva anterior

      const endTime = new Date(tomorrow);
      endTime.setHours(10, 30, 0, 0);

      const conflictingReserva = {
        espacioId: createdEspacioId,
        emailCliente: 'otro@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString()
      };

      await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(conflictingReserva)
        .expect(400); // Debe fallar por conflicto
    });

    it('should get all reservas with relationships', async () => {
      const response = await request(app.getHttpServer())
        .get('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .expect(200);

      expect(response.body).toHaveProperty('reservas');
      expect(response.body.reservas.length).toBeGreaterThan(0);
      
      const reserva = response.body.reservas.find(r => r.id === createdReservaId);
      expect(reserva).toBeDefined();
      expect(reserva).toHaveProperty('espacio');
      expect(reserva.espacio.id).toBe(createdEspacioId);
    });

    it('should update reserva', async () => {
      const newEndTime = new Date();
      newEndTime.setDate(newEndTime.getDate() + 1);
      newEndTime.setHours(12, 0, 0, 0); // Extender la reserva

      const updateData = {
        fechaFin: newEndTime.toISOString()
      };

      const response = await request(app.getHttpServer())
        .put(`/booking/reservas/${createdReservaId}`)
        .set('X-API-KEY', API_KEY)
        .send(updateData)
        .expect(200);

      expect(new Date(response.body.fechaFin)).toEqual(newEndTime);
    });
  });

  describe(' Business Rules Integration', () => {
    it('should enforce weekly reservation limit', async () => {
      const email = 'limit-test@example.com';
      
      // Crear 3 reservas para la misma semana
      for (let i = 0; i < 3; i++) {
        const startTime = new Date();
        startTime.setDate(startTime.getDate() + 2 + i);
        startTime.setHours(9 + i, 0, 0, 0);

        const endTime = new Date(startTime);
        endTime.setHours(startTime.getHours() + 1);

        await request(app.getHttpServer())
          .post('/booking/reservas')
          .set('X-API-KEY', API_KEY)
          .send({
            espacioId: createdEspacioId,
            emailCliente: email,
            fechaInicio: startTime.toISOString(),
            fechaFin: endTime.toISOString()
          })
          .expect(201);
      }

      // La cuarta reserva debe fallar
      const fourthTime = new Date();
      fourthTime.setDate(fourthTime.getDate() + 5);
      fourthTime.setHours(15, 0, 0, 0);

      const fourthEndTime = new Date(fourthTime);
      fourthEndTime.setHours(16, 0, 0, 0);

      await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send({
          espacioId: createdEspacioId,
          emailCliente: email,
          fechaInicio: fourthTime.toISOString(),
          fechaFin: fourthEndTime.toISOString()
        })
        .expect(400); // Debe fallar por límite semanal
    });
  });

  describe('🧹 Cleanup Integration', () => {
    it('should delete reserva', async () => {
      await request(app.getHttpServer())
        .delete(`/booking/reservas/${createdReservaId}/cancel`)
        .set('X-API-KEY', API_KEY)
        .expect(204); // No Content es correcto para cancel

      // Verificar que se eliminó
      await request(app.getHttpServer())
        .get(`/booking/reservas/${createdReservaId}`)
        .set('X-API-KEY', API_KEY)
        .expect(404);
    });

    it('should create reserva with notas', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 15);
      tomorrow.setHours(14, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(16, 0, 0, 0);

      const reservaData = {
        espacioId: createdEspacioId,
        emailCliente: 'notas-test@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString(),
        notas: 'Esta es una reunión muy importante para discutir el futuro de la empresa. Se requiere proyector y coffee break.'
      };

      const response = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.notas).toBe(reservaData.notas);
      expect(response.body.emailCliente).toBe(reservaData.emailCliente);
      
      // Limpiar esta reserva
      await request(app.getHttpServer())
        .delete(`/booking/reservas/${response.body.id}/cancel`)
        .set('X-API-KEY', API_KEY)
        .expect(204);
    });

    it('should create reserva without notas (optional field)', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 16);
      tomorrow.setHours(9, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(11, 0, 0, 0);

      const reservaData = {
        espacioId: createdEspacioId,
        emailCliente: 'sin-notas@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString()
        // Sin campo notas
      };

      const response = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.notas).toBeNull();
      
      // Limpiar esta reserva
      await request(app.getHttpServer())
        .delete(`/booking/reservas/${response.body.id}/cancel`)
        .set('X-API-KEY', API_KEY)
        .expect(204);
    });

    it('should reject notas that exceed 1500 characters', async () => {
      const longNotes = 'A'.repeat(1501); // 1501 caracteres

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 17);
      tomorrow.setHours(10, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      // Usar un espacio válido que existe en el seed
      const reservaData = {
        espacioId: '88888888-9999-aaaa-bbbb-cccccccccccc', // ID del espacio 'Oficina Freelancer' del seed
        emailCliente: 'notas-largas@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString(),
        notas: longNotes
      };

      const response = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData)
        .expect(400);
      
      // La respuesta debe contener el error de validación de notas
      const errorMessage = Array.isArray(response.body.message) ? response.body.message.join(' ') : response.body.message;
      expect(errorMessage).toContain('notas no puede exceder las 300 palabras');
    });

    it('should update reserva notas', async () => {
      // Primero crear una reserva
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 18);
      tomorrow.setHours(13, 0, 0, 0);

      const endTime = new Date(tomorrow);
      endTime.setHours(15, 0, 0, 0);

      const reservaData = {
        espacioId: createdEspacioId,
        emailCliente: 'update-notas@example.com',
        fechaInicio: tomorrow.toISOString(),
        fechaFin: endTime.toISOString(),
        notas: 'Notas originales'
      };

      const createResponse = await request(app.getHttpServer())
        .post('/booking/reservas')
        .set('X-API-KEY', API_KEY)
        .send(reservaData)
        .expect(201);

      const reservaId = createResponse.body.id;

      // Luego actualizar las notas
      const updateData = {
        notas: 'Notas actualizadas con información adicional sobre la reunión.'
      };

      const updateResponse = await request(app.getHttpServer())
        .put(`/booking/reservas/${reservaId}`)
        .set('X-API-KEY', API_KEY)
        .send(updateData)
        .expect(200);

      expect(updateResponse.body.notas).toBe(updateData.notas);
      
      // Limpiar esta reserva
      await request(app.getHttpServer())
        .delete(`/booking/reservas/${reservaId}/cancel`)
        .set('X-API-KEY', API_KEY)
        .expect(204);
    });

    it('should delete espacio', async () => {
      await request(app.getHttpServer())
        .delete(`/booking/espacios/${createdEspacioId}`)
        .set('X-API-KEY', API_KEY)
        .expect(204); // No Content es el código correcto para DELETE
    });

    it('should delete lugar', async () => {
      await request(app.getHttpServer())
        .delete(`/booking/lugares/${createdLugarId}`)
        .set('X-API-KEY', API_KEY)
        .expect(204); // No Content es el código correcto para DELETE
    });
  });
});
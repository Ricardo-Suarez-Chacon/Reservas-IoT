import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { default as request } from 'supertest';
import { AppModule } from '../app.module';

describe('IoT REST API Integration (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  // Note: These tests expect the backend to be running with @Public() decorators
  // In production, proper authentication would be required

  describe('GET /iot/dashboard/overview', () => {
    it('should return dashboard overview data', () => {
      return request(app.getHttpServer())
        .get('/iot/dashboard/overview')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('resumenGeneral');
          expect(res.body).toHaveProperty('lugares');
          expect(res.body.resumenGeneral).toHaveProperty('totalLugares');
          expect(res.body.resumenGeneral).toHaveProperty('totalEspacios');
          expect(res.body.resumenGeneral).toHaveProperty('totalDispositivos');
          expect(res.body.resumenGeneral).toHaveProperty('totalAlertasActivas');
        });
    });
  });

  describe('GET /iot/alerts', () => {
    it('should return paginated alerts', () => {
      return request(app.getHttpServer())
        .get('/iot/alerts')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('pagination');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.pagination).toHaveProperty('total');
          expect(res.body.pagination).toHaveProperty('limit');
          expect(res.body.pagination).toHaveProperty('offset');
        });
    });

    it('should filter alerts by status', () => {
      return request(app.getHttpServer())
        .get('/iot/alerts?status=active')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('filters');
          expect(res.body.filters).toHaveProperty('status', 'active');
        });
    });
  });

  describe('Health and Status Endpoints', () => {
    it('should return app status', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Hello World!');
    });
  });
});
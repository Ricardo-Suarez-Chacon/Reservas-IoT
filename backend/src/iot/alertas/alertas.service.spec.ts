import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertasService } from './alertas.service';
import { Alerta } from '../domain/entities/alerta.entity';
import { TelemetryAggregations } from '../domain/entities/telemetry-aggregation.entity';
import { MESSAGE_BROKER_TOKEN } from '../../shared/interfaces/message-broker.interface';
import { GemeloDigitalService } from '../gemelo-digital/gemelo-digital.service';
import { GetEspacioByIdUseCase } from '../../booking/application/use-cases/get-espacio-by-id.use-case';
import { GetReservasUseCase } from '../../booking/application/use-cases/get-reservas.use-case';
import { MqttNotificationService } from '../infrastructure/messaging/mqtt-notification.service';

describe('AlertasService', () => {
  let service: AlertasService;
  let alertaRepository: Repository<Alerta>;
  let telemetryRepository: Repository<TelemetryAggregations>;

  // Mock repositories
  const mockAlertaRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockTelemetryRepository = {
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    upsert: jest.fn(),
  };

  // Mock dependencies
  const mockMessageBroker = {
    publish: jest.fn(),
  };

  const mockGemeloDigitalService = {
    updateDesiredState: jest.fn(),
  };

  const mockGetEspacioByIdUseCase = {
    execute: jest.fn(),
  };

  const mockGetReservasUseCase = {
    execute: jest.fn(),
  };

  const mockMqttNotificationService = {
    publishNewAlert: jest.fn(),
    publishResolvedAlert: jest.fn(),
    publishEspacioTelemetry: jest.fn(),
    publishDashboardSummary: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertasService,
        {
          provide: getRepositoryToken(Alerta),
          useValue: mockAlertaRepository,
        },
        {
          provide: getRepositoryToken(TelemetryAggregations),
          useValue: mockTelemetryRepository,
        },
        {
          provide: MESSAGE_BROKER_TOKEN,
          useValue: mockMessageBroker,
        },
        {
          provide: GemeloDigitalService,
          useValue: mockGemeloDigitalService,
        },
        {
          provide: GetEspacioByIdUseCase,
          useValue: mockGetEspacioByIdUseCase,
        },
        {
          provide: GetReservasUseCase,
          useValue: mockGetReservasUseCase,
        },
        {
          provide: MqttNotificationService,
          useValue: mockMqttNotificationService,
        },
      ],
    }).compile();

    service = module.get<AlertasService>(AlertasService);
    alertaRepository = module.get<Repository<Alerta>>(getRepositoryToken(Alerta));
    telemetryRepository = module.get<Repository<TelemetryAggregations>>(getRepositoryToken(TelemetryAggregations));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getTelemetryBuffer', () => {
    it('should return telemetry buffer for a given espacioId', () => {
      const espacioId = 'test-espacio-id';
      const result = service.getTelemetryBuffer(espacioId);
      
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array for unknown espacioId', () => {
      const espacioId = 'unknown-espacio-id';
      const result = service.getTelemetryBuffer(espacioId);
      
      expect(result).toEqual([]);
    });
  });

  describe('getBufferStats', () => {
    it('should return buffer statistics', () => {
      const stats = service.getBufferStats();
      
      expect(stats).toBeDefined();
      expect(stats).toHaveProperty('totalEspacios');
      expect(stats).toHaveProperty('espaciosConDatos');
      expect(typeof stats.totalEspacios).toBe('number');
      expect(Array.isArray(stats.espaciosConDatos)).toBe(true);
    });
  });

  describe('handleTelemetryMessage', () => {
    it('should handle invalid JSON payload gracefully', async () => {
      const topic = 'sites/test-lugar/offices/test-espacio/telemetry';
      const payload = 'invalid-json';

      await expect(service.handleTelemetryMessage(topic, payload)).resolves.not.toThrow();
    });

    it('should handle invalid JSON payload gracefully', async () => {
      const topic = 'sites/test-lugar/offices/test-espacio/telemetry';
      const payload = 'invalid-json';

      await expect(service.handleTelemetryMessage(topic, payload)).resolves.not.toThrow();
    });
  });
});

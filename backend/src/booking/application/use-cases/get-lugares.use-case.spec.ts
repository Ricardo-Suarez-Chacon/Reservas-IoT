import { Test, TestingModule } from '@nestjs/testing';
import { GetLugaresUseCase } from './get-lugares.use-case';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { GetLugaresQueryDto } from '../dto/get-lugares-query.dto';

describe('GetLugaresUseCase', () => {
  let useCase: GetLugaresUseCase;

  // Mock repository
  const mockLugarRepository = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetLugaresUseCase,
        {
          provide: LUGAR_REPOSITORY_TOKEN,
          useValue: mockLugarRepository,
        },
      ],
    }).compile();

    useCase = module.get<GetLugaresUseCase>(GetLugaresUseCase);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(useCase).toBeDefined();
  });

  describe('execute', () => {
    it('should return all lugares from repository with proper response format', async () => {
      const mockRepositoryResponse = {
        lugares: [
          {
            id: 'lugar-1',
            nombre: 'Campus Principal',
            ciudad: 'Medellín',
            pais: 'Colombia',
            tipoEdificacion: 'Oficina',
            sucursalId: 'COL_MED_001',
            ubicacion: { lat: 6.2442, lon: -75.5812 },
            espacios: []
          },
          {
            id: 'lugar-2',
            nombre: 'Sede Norte',
            ciudad: 'Bogotá',
            pais: 'Colombia',
            tipoEdificacion: 'Edificio',
            sucursalId: 'COL_BOG_001',
            ubicacion: { lat: 4.6097, lon: -74.0817 },
            espacios: []
          },
        ],
        total: 2,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockLugarRepository.findAll.mockResolvedValue(mockRepositoryResponse);

      const query: GetLugaresQueryDto = { page: 1, per_page: 10 };
      const result = await useCase.execute(query);

      expect(mockLugarRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 10,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });

      expect(result.data).toEqual(mockRepositoryResponse.lugares);
      expect(result.data).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.currentPage).toBe(1);
      expect(result.pagination.perPage).toBe(20);
    });

    it('should return empty result when no lugares exist', async () => {
      const mockRepositoryResponse = { 
        lugares: [], 
        total: 0,
        page: 1,
        per_page: 20,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false,
      };
      mockLugarRepository.findAll.mockResolvedValue(mockRepositoryResponse);

      const query: GetLugaresQueryDto = { page: 1, per_page: 10 };
      const result = await useCase.execute(query);

      expect(mockLugarRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 10,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });

      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(0);
    });

    it('should handle repository errors', async () => {
      const error = new Error('Database connection failed');
      mockLugarRepository.findAll.mockRejectedValue(error);

      const query: GetLugaresQueryDto = { page: 1, per_page: 10 };
      await expect(useCase.execute(query)).rejects.toThrow('Database connection failed');
      
      expect(mockLugarRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 10,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });
    });

    it('should maintain data integrity', async () => {
      const mockRepositoryResponse = {
        lugares: [
          {
            id: 'lugar-1',
            nombre: 'Test Lugar',
            ciudad: 'Test Ciudad',
            pais: 'Test País',
            tipoEdificacion: 'Oficina',
            sucursalId: 'TEST_001',
            espacios: []
          },
        ],
        total: 1,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockLugarRepository.findAll.mockResolvedValue(mockRepositoryResponse);

      const query: GetLugaresQueryDto = { page: 1, per_page: 10 };
      const result = await useCase.execute(query);

      // Verify all required fields are present
      expect(result.data[0]).toHaveProperty('id');
      expect(result.data[0]).toHaveProperty('nombre');
      expect(result.data[0]).toHaveProperty('ciudad');
      expect(result.data[0]).toHaveProperty('pais');
      expect(result.data[0]).toHaveProperty('tipoEdificacion');
      expect(result.data[0]).toHaveProperty('sucursalId');
    });

    it('should handle pagination parameters', async () => {
      const mockRepositoryResponse = { 
        lugares: [], 
        total: 0,
        page: 2,
        per_page: 5,
        totalPages: 0,
        hasPrevious: true,
        hasNext: false,
      };
      mockLugarRepository.findAll.mockResolvedValue(mockRepositoryResponse);

      const query: GetLugaresQueryDto = { page: 2, per_page: 5 };
      await useCase.execute(query);

      expect(mockLugarRepository.findAll).toHaveBeenCalledWith({
        page: 2,
        per_page: 5,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });
    });
  });

  describe('domain logic', () => {
    it('should follow hexagonal architecture principles', () => {
      // Use case should only depend on repository interface, not implementation
      expect(useCase).toBeInstanceOf(GetLugaresUseCase);
      
      // Should not have direct dependencies on external frameworks
      const useCaseProperties = Object.getOwnPropertyNames(useCase);
      expect(useCaseProperties).not.toContain('typeormRepository');
      expect(useCaseProperties).not.toContain('database');
    });

    it('should transform repository response to proper API format', async () => {
      // The use case should transform repository response to GetLugaresResponseDto
      const mockRepositoryResponse = { 
        lugares: [{ id: '1', nombre: 'Test', ciudad: 'Test', pais: 'Test', espacios: [] }], 
        total: 1,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };
      mockLugarRepository.findAll.mockResolvedValue(mockRepositoryResponse);

      const query: GetLugaresQueryDto = { page: 1, per_page: 10 };
      const result = await useCase.execute(query);

      // Should return transformed response, not raw repository response
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('pagination');
      expect(result).toHaveProperty('filters');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('executionTimeMs');
      
      expect(result.data).toEqual(mockRepositoryResponse.lugares);
      expect(mockLugarRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 10,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });
    });
  });
});
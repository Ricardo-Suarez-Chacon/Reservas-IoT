import { Test, TestingModule } from '@nestjs/testing';
import { GetLugaresUseCase } from './get-lugares.use-case';
import { GetLugaresQueryDto } from '../dto/get-lugares-query.dto';
import { LUGAR_REPOSITORY_TOKEN, ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { Lugar } from '../../domain/entities/lugar.entity';

describe('GetLugaresUseCase - Advanced Query Tests', () => {
  let useCase: GetLugaresUseCase;
  let mockRepository: jest.Mocked<ILugarRepository>;

  // Datos de prueba
  const testLugares: Lugar[] = [
    {
      id: '1',
      nombre: 'Torre Empresarial Colombia',
      sucursalId: 'COL_BOG_01',
      pais: 'Colombia',
      ciudad: 'Bogotá',
      tipoEdificacion: 'Edificio',
      ubicacion: { lat: 4.6097, lon: -74.0817 },
      espacios: []
    },
    {
      id: '2',
      nombre: 'Casa Campestre Medellín',
      sucursalId: 'COL_MED_01',
      pais: 'Colombia',
      ciudad: 'Medellín',
      tipoEdificacion: 'Campestre',
      ubicacion: { lat: 6.2442, lon: -75.5812 },
      espacios: []
    },
    {
      id: '3',
      nombre: 'Oficina Panamá Centro',
      sucursalId: 'PAN_CPC_01',
      pais: 'Panamá',
      ciudad: 'Ciudad de Panamá',
      tipoEdificacion: 'Oficina',
      ubicacion: { lat: 8.9824, lon: -79.5199 },
      espacios: []
    },
    {
      id: '4',
      nombre: 'Torre World Trade Center',
      sucursalId: 'PAN_WTC_01',
      pais: 'Panamá',
      ciudad: 'Ciudad de Panamá',
      tipoEdificacion: 'Edificio',
      ubicacion: { lat: 8.9681, lon: -79.5333 },
      espacios: []
    },
    {
      id: '5',
      nombre: 'Centro Comercial Andino',
      sucursalId: 'COL_BOG_02',
      pais: 'Colombia',
      ciudad: 'Bogotá',
      tipoEdificacion: 'Centro Comercial',
      ubicacion: { lat: 4.6678, lon: -74.0567 },
      espacios: []
    }
  ];

  beforeEach(async () => {
    const mockRepo = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetLugaresUseCase,
        {
          provide: LUGAR_REPOSITORY_TOKEN,
          useValue: mockRepo,
        },
      ],
    }).compile();

    useCase = module.get<GetLugaresUseCase>(GetLugaresUseCase);
    mockRepository = module.get(LUGAR_REPOSITORY_TOKEN);
  });

  describe('🔄 Compatibilidad hacia atrás', () => {
    it('debe funcionar sin parámetros (comportamiento original)', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = {};
      const result = await useCase.execute(query);

      expect(mockRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 20,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });

      expect(result.data).toEqual(testLugares);
      expect(result.pagination.currentPage).toBe(1);
      expect(result.pagination.perPage).toBe(20);
    });
  });

  describe('📄 Funcionalidad de paginación', () => {
    it('debe configurar correctamente la paginación', async () => {
      const mockResult = {
        lugares: testLugares.slice(0, 2),
        total: testLugares.length,
        page: 1,
        per_page: 2,
        totalPages: 3,
        hasPrevious: false,
        hasNext: true,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { page: 1, per_page: 2 };
      const result = await useCase.execute(query);

      expect(mockRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 2,
        orderBy: undefined,
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });

      expect(result.pagination.currentPage).toBe(1);
      expect(result.pagination.perPage).toBe(2);
      expect(result.pagination.totalPages).toBe(3);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.hasPrevious).toBe(false);
      expect(result.pagination.nextPage).toBe(2);
      expect(result.pagination.previousPage).toBeNull();
    });

    it('debe calcular correctamente metadatos de páginas intermedias', async () => {
      const mockResult = {
        lugares: testLugares.slice(2, 4),
        total: testLugares.length,
        page: 2,
        per_page: 2,
        totalPages: 3,
        hasPrevious: true,
        hasNext: true,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { page: 2, per_page: 2 };
      const result = await useCase.execute(query);

      expect(result.pagination.currentPage).toBe(2);
      expect(result.pagination.hasPrevious).toBe(true);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.previousPage).toBe(1);
      expect(result.pagination.nextPage).toBe(3);
    });
  });

  describe('🔤 Funcionalidad de ordenamiento', () => {
    it('debe construir información de ordenamiento para campo simple', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { orderBy: 'pais' };
      const result = await useCase.execute(query);

      expect(mockRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 20,
        orderBy: 'pais',
        pais: undefined,
        ciudad: undefined,
        tipoEdificacion: undefined,
        search: undefined,
      });

      expect(result.sort).toBeDefined();
      expect(result.sort?.fields).toEqual(['pais']);
      expect(result.sort?.directions).toEqual(['asc']);
      expect(result.sort?.description).toBe('pais:asc');
    });

    it('debe construir información de ordenamiento para múltiples campos', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { orderBy: 'pais,ciudad' };
      const result = await useCase.execute(query);

      expect(result.sort?.fields).toEqual(['pais', 'ciudad']);
      expect(result.sort?.directions).toEqual(['asc', 'asc']);
      expect(result.sort?.description).toBe('pais:asc, ciudad:asc');
    });

    it('debe manejar direcciones específicas', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { orderBy: 'pais:desc,nombre:asc' };
      const result = await useCase.execute(query);

      expect(result.sort?.fields).toEqual(['pais', 'nombre']);
      expect(result.sort?.directions).toEqual(['desc', 'asc']);
      expect(result.sort?.description).toBe('pais:desc, nombre:asc');
    });
  });

  describe('🎯 Funcionalidad de filtros', () => {
    it('debe construir información de filtros correctamente', async () => {
      const mockResult = {
        lugares: testLugares.filter(l => l.pais === 'Colombia'),
        total: 3,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = { 
        pais: 'Colombia',
        ciudad: 'Bogotá',
        search: 'Torre'
      };
      const result = await useCase.execute(query);

      expect(mockRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 20,
        orderBy: undefined,
        pais: 'Colombia',
        ciudad: 'Bogotá',
        tipoEdificacion: undefined,
        search: 'Torre',
      });

      expect(result.filters?.pais).toBe('Colombia');
      expect(result.filters?.ciudad).toBe('Bogotá');
      expect(result.filters?.search).toBe('Torre');
      expect(result.filters?.hasFilters).toBe(true);
      expect(result.filters?.activeFiltersCount).toBe(3);
    });

    it('debe detectar cuando no hay filtros activos', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = {};
      const result = await useCase.execute(query);

      expect(result.filters?.hasFilters).toBe(false);
      expect(result.filters?.activeFiltersCount).toBe(0);
    });
  });

  describe('� Metadatos de respuesta', () => {
    it('debe incluir timestamp y tiempo de ejecución', async () => {
      const mockResult = {
        lugares: testLugares,
        total: testLugares.length,
        page: 1,
        per_page: 20,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = {};
      const result = await useCase.execute(query);

      expect(result.timestamp).toBeDefined();
      expect(result.executionTimeMs).toBeDefined();
      expect(typeof result.executionTimeMs).toBe('number');
      expect(result.executionTimeMs).toBeGreaterThanOrEqual(0);
    });
  });

  describe('🔄 Casos complejos', () => {
    it('debe manejar correctamente consultas complejas', async () => {
      const mockResult = {
        lugares: testLugares.filter(l => l.pais === 'Colombia').slice(0, 1),
        total: 3,
        page: 1,
        per_page: 1,
        totalPages: 3,
        hasPrevious: false,
        hasNext: true,
      };

      mockRepository.findAll.mockResolvedValue(mockResult);

      const query: GetLugaresQueryDto = {
        page: 1,
        per_page: 1,
        orderBy: 'ciudad:desc',
        pais: 'Colombia',
        tipoEdificacion: 'Edificio',
        search: 'Torre'
      };

      const result = await useCase.execute(query);

      expect(mockRepository.findAll).toHaveBeenCalledWith({
        page: 1,
        per_page: 1,
        orderBy: 'ciudad:desc',
        pais: 'Colombia',
        ciudad: undefined,
        tipoEdificacion: 'Edificio',
        search: 'Torre',
      });

      // Verificar que se incluyen todos los metadatos
      expect(result.data).toBeDefined();
      expect(result.pagination).toBeDefined();
      expect(result.sort).toBeDefined();
      expect(result.filters).toBeDefined();
      expect(result.timestamp).toBeDefined();
      expect(result.executionTimeMs).toBeDefined();

      // Verificar valores específicos
      expect(result.pagination.currentPage).toBe(1);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.sort?.fields).toEqual(['ciudad']);
      expect(result.sort?.directions).toEqual(['desc']);
      expect(result.filters?.activeFiltersCount).toBe(3);
    });
  });
});
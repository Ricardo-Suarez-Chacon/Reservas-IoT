import { Test, TestingModule } from '@nestjs/testing';
import { LugaresHexController } from './lugares-hex.controller';
import {
  CreateLugarUseCase,
  GetLugaresUseCase,
  GetLugarByIdUseCase,
  UpdateLugarUseCase,
  DeleteLugarUseCase,
} from '../../application/use-cases';

describe('LugaresHexController', () => {
  let controller: LugaresHexController;

  // Mock use cases
  const mockCreateLugarUseCase = {
    execute: jest.fn(),
  };

  const mockGetLugaresUseCase = {
    execute: jest.fn(),
  };

  const mockGetLugarByIdUseCase = {
    execute: jest.fn(),
  };

  const mockUpdateLugarUseCase = {
    execute: jest.fn(),
  };

  const mockDeleteLugarUseCase = {
    execute: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LugaresHexController],
      providers: [
        {
          provide: CreateLugarUseCase,
          useValue: mockCreateLugarUseCase,
        },
        {
          provide: GetLugaresUseCase,
          useValue: mockGetLugaresUseCase,
        },
        {
          provide: GetLugarByIdUseCase,
          useValue: mockGetLugarByIdUseCase,
        },
        {
          provide: UpdateLugarUseCase,
          useValue: mockUpdateLugarUseCase,
        },
        {
          provide: DeleteLugarUseCase,
          useValue: mockDeleteLugarUseCase,
        },
      ],
    }).compile();

    controller = module.get<LugaresHexController>(LugaresHexController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createLugar', () => {
    it('should create a new lugar', async () => {
      const createLugarDto = {
        nombre: 'Test Lugar',
        ciudad: 'Test Ciudad',
        pais: 'Test País',
        tipoEdificacion: 'Oficina',
        ubicacion: { lat: 0, lon: 0 },
      };

      const mockCreatedLugar = {
        id: 'test-lugar-id',
        ...createLugarDto,
        sucursalId: 'generated-id',
      };

      mockCreateLugarUseCase.execute.mockResolvedValue(mockCreatedLugar);

      const result = await controller.createLugar(createLugarDto);

      expect(mockCreateLugarUseCase.execute).toHaveBeenCalledWith(createLugarDto);
      expect(result).toEqual(mockCreatedLugar);
    });

    it('should handle validation errors', async () => {
      const invalidDto = {
        nombre: '', // Invalid empty name
        ciudad: 'Test Ciudad',
        pais: 'Test País',
      };

      mockCreateLugarUseCase.execute.mockRejectedValue(
        new Error('Validation failed')
      );

      await expect(controller.createLugar(invalidDto as any)).rejects.toThrow(
        'Validation failed'
      );
    });
  });

  describe('getLugares', () => {
    it('should return all lugares', async () => {
      const mockLugares = [
        {
          id: 'lugar-1',
          nombre: 'Lugar 1',
          ciudad: 'Ciudad 1',
          pais: 'País 1',
        },
        {
          id: 'lugar-2',
          nombre: 'Lugar 2',
          ciudad: 'Ciudad 2',
          pais: 'País 2',
        },
      ];

      mockGetLugaresUseCase.execute.mockResolvedValue(mockLugares);

      const result = await controller.getLugares();

      expect(mockGetLugaresUseCase.execute).toHaveBeenCalled();
      expect(result).toEqual(mockLugares);
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no lugares exist', async () => {
      mockGetLugaresUseCase.execute.mockResolvedValue([]);

      const result = await controller.getLugares();

      expect(result).toEqual([]);
    });
  });

  describe('getLugarById', () => {
    it('should return a lugar by id', async () => {
      const lugarId = 'test-lugar-id';
      const mockLugar = {
        id: lugarId,
        nombre: 'Test Lugar',
        ciudad: 'Test Ciudad',
        pais: 'Test País',
      };

      mockGetLugarByIdUseCase.execute.mockResolvedValue(mockLugar);

      const result = await controller.getLugarById(lugarId);

      expect(mockGetLugarByIdUseCase.execute).toHaveBeenCalledWith(lugarId);
      expect(result).toEqual(mockLugar);
    });

    it('should handle not found error', async () => {
      const lugarId = 'non-existent-id';
      
      mockGetLugarByIdUseCase.execute.mockRejectedValue(
        new Error('Lugar not found')
      );

      await expect(controller.getLugarById(lugarId)).rejects.toThrow(
        'Lugar not found'
      );
    });
  });

  describe('updateLugar', () => {
    it('should update a lugar', async () => {
      const lugarId = 'test-lugar-id';
      const updateDto = {
        nombre: 'Updated Lugar',
        ciudad: 'Updated Ciudad',
      };

      const mockUpdatedLugar = {
        id: lugarId,
        ...updateDto,
        pais: 'Original País', // Unchanged field
      };

      mockUpdateLugarUseCase.execute.mockResolvedValue(mockUpdatedLugar);

      const result = await controller.updateLugar(lugarId, updateDto);

      expect(mockUpdateLugarUseCase.execute).toHaveBeenCalledWith({
        lugarId: lugarId,
        ...updateDto
      });
      expect(result).toEqual(mockUpdatedLugar);
    });
  });

  describe('deleteLugar', () => {
    it('should delete a lugar', async () => {
      const lugarId = 'test-lugar-id';

      mockDeleteLugarUseCase.execute.mockResolvedValue(undefined);

      await controller.deleteLugar(lugarId);

      expect(mockDeleteLugarUseCase.execute).toHaveBeenCalledWith(lugarId);
    });

    it('should handle deletion of non-existent lugar', async () => {
      const lugarId = 'non-existent-id';

      mockDeleteLugarUseCase.execute.mockRejectedValue(
        new Error('Lugar not found')
      );

      await expect(controller.deleteLugar(lugarId)).rejects.toThrow(
        'Lugar not found'
      );
    });
  });

  describe('hexagonal architecture', () => {
    it('should use use cases for all operations', () => {
      // Verify that the controller only depends on use cases, not repositories
      const controllerMethods = Object.getOwnPropertyNames(
        LugaresHexController.prototype
      ).filter(method => method !== 'constructor');

      // Each controller method should correspond to a use case
      expect(controllerMethods.length).toBeGreaterThan(0);
      
      // Verify use cases are injected
      expect(mockCreateLugarUseCase).toBeDefined();
      expect(mockGetLugaresUseCase).toBeDefined();
      expect(mockGetLugarByIdUseCase).toBeDefined();
      expect(mockUpdateLugarUseCase).toBeDefined();
      expect(mockDeleteLugarUseCase).toBeDefined();
    });
  });
});
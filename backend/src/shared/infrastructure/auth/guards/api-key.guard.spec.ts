import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ApiKeyGuard } from './api-key.guard';

const mockConfigService = {
  get: jest.fn(),
};

const mockReflector = {
  getAllAndOverride: jest.fn(),
};

describe('ApiKeyGuard', () => {
  let guard: ApiKeyGuard;
  let configService: ConfigService;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApiKeyGuard,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    guard = module.get<ApiKeyGuard>(ApiKeyGuard);
    configService = module.get<ConfigService>(ConfigService);
    reflector = module.get<Reflector>(Reflector);
    jest.clearAllMocks();
  });

  const createMockContext = (headers: any = {}): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ headers }),
      }),
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as any;
  };

  describe('canActivate', () => {
    it('should allow access to public endpoints', () => {
      mockReflector.getAllAndOverride.mockReturnValue(true); // isPublic = true

      const context = createMockContext();
      const result = guard.canActivate(context);

      expect(result).toBe(true);
      expect(configService.get).not.toHaveBeenCalled();
    });

    it('should allow access with valid API key', () => {
      mockReflector.getAllAndOverride.mockReturnValue(false); // isPublic = false
      mockConfigService.get.mockReturnValue('valid-api-key');

      const context = createMockContext({ 'x-api-key': 'valid-api-key' });
      const result = guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should deny access with invalid API key', () => {
      mockReflector.getAllAndOverride.mockReturnValue(false);
      mockConfigService.get.mockReturnValue('valid-api-key');

      const context = createMockContext({ 'x-api-key': 'invalid-key' });

      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it('should deny access without API key', () => {
      mockReflector.getAllAndOverride.mockReturnValue(false);
      mockConfigService.get.mockReturnValue('valid-api-key');

      const context = createMockContext({}); // No headers

      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it('should deny access when API_KEY is not configured', () => {
      mockReflector.getAllAndOverride.mockReturnValue(false);
      mockConfigService.get.mockReturnValue(undefined); // No API_KEY configured

      const context = createMockContext({ 'x-api-key': 'any-key' });
      const result = guard.canActivate(context);

      expect(result).toBe(false);
    });
  });
});

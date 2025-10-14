import { 
  Controller, 
  Get, 
  Put, 
  Post,
  Param, 
  Body, 
  Query,
  Logger,
  ParseUUIDPipe,
  HttpStatus,
  HttpException,
  NotFoundException
} from '@nestjs/common';
import { GemeloDigitalService } from './gemelo-digital.service';
import type { 
  UpdateDeviceConfigDto, 
  DigitalTwinResponseDto,
  DigitalTwinSummaryDto 
} from '../interfaces/dtos/iot.dto';
import { GetEspacioByIdUseCase } from '../../booking/application/use-cases/get-espacio-by-id.use-case';
import { GetLugarByIdUseCase } from '../../booking/application/use-cases/get-lugar-by-id.use-case';
import { Public } from '../../shared/infrastructure/auth/decorators/public.decorator';

@Controller('gemelo-digital')
export class GemeloDigitalController {
  private readonly logger = new Logger(GemeloDigitalController.name);

  constructor(
    private readonly gemeloDigitalService: GemeloDigitalService,
    private readonly getEspacioByIdUseCase: GetEspacioByIdUseCase,
    private readonly getLugarByIdUseCase: GetLugarByIdUseCase,
  ) {}

  /**
   * 🆕 POST /gemelo-digital/:espacioId/initialize
   * Crear/inicializar gemelo digital con configuración estándar
   */
  @Post(':espacioId/initialize')
  @Public()
  async initializeDigitalTwin(
    @Param('espacioId') espacioId: string,
    @Body() config?: {
      samplingIntervalSec?: number;
      co2AlertThreshold?: number;
    }
  ): Promise<{
    success: boolean;
    data: Record<string, unknown>;
    message: string;
    timestamp: string;
  }> {
    try {
      // Verificar que el espacio existe
      const espacio = await this.getEspacioByIdUseCase.execute(espacioId);

      // Configuración por defecto
      const defaultConfig = {
        samplingIntervalSec: config?.samplingIntervalSec || 60,
        co2AlertThreshold: config?.co2AlertThreshold || 1000
      };

      // Crear/inicializar el gemelo digital
      const digitalTwin = await this.gemeloDigitalService.initializeDigitalTwin(
        espacioId,
        espacio.lugarId,
        defaultConfig
      );

      return {
        success: true,
        data: {
          espacioId,
          espacioNombre: espacio.nombre,
          lugarId: espacio.lugarId,
          config: digitalTwin,
          mqttTopic: `sites/${espacio.lugarId}/offices/${espacioId}/desired`
        },
        message: 'Gemelo digital inicializado exitosamente',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.logger.error(`Error inicializando gemelo digital ${espacioId}: ${error.message}`);
      return {
        success: false,
        data: { error: error.message },
        message: 'Error al inicializar gemelo digital',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * 🆕 POST /gemelo-digital
   * Crear gemelo digital especificando espacioId en el body
   */
  @Post()
  @Public()
  async createDigitalTwin(
    @Body() createDto: {
      espacioId: string;
      samplingIntervalSec?: number;
      co2AlertThreshold?: number;
    }
  ): Promise<{
    success: boolean;
    data: Record<string, unknown>;
    message: string;
    timestamp: string;
  }> {
    try {
      const { espacioId, ...config } = createDto;

      // Verificar que el espacio existe
      const espacio = await this.getEspacioByIdUseCase.execute(espacioId);

      // Configuración por defecto
      const defaultConfig = {
        samplingIntervalSec: config.samplingIntervalSec || 60,
        co2AlertThreshold: config.co2AlertThreshold || 1000
      };

      // Crear el gemelo digital
      const digitalTwin = await this.gemeloDigitalService.initializeDigitalTwin(
        espacioId,
        espacio.lugarId,
        defaultConfig
      );

      return {
        success: true,
        data: {
          espacioId,
          espacioNombre: espacio.nombre,
          lugarId: espacio.lugarId,
          config: digitalTwin
        },
        message: 'Gemelo digital creado exitosamente',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.logger.error(`Error creando gemelo digital: ${error.message}`);
      return {
        success: false,
        data: { error: error.message },
        message: 'Error al crear gemelo digital',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * 🧪 POST /gemelo-digital/test/:espacioId/update
   * Endpoint público para testing de actualización del gemelo digital
   */
  @Post('test/:espacioId/update')
  @Public()
  async testUpdateConfig(
    @Param('espacioId') espacioId: string,
    @Body() updateDto: UpdateDeviceConfigDto
  ): Promise<{
    success: boolean;
    data: Record<string, unknown>;
    timestamp: string;
  }> {
    try {
      // Valores por defecto para testing
      const testUpdate: UpdateDeviceConfigDto = {
        samplingIntervalSec: updateDto.samplingIntervalSec || 60,
        co2AlertThreshold: updateDto.co2AlertThreshold || 1200
      };

      // Usar lugar por defecto para testing
      const lugarId = 'd63f9fc3-8df5-4878-8b68-31cc0948c2bb';
      
      const updatedConfig = await this.gemeloDigitalService.updateDesiredState(
        espacioId,
        lugarId,
        testUpdate
      );

      return {
        success: true,
        data: {
          message: 'Configuración actualizada y enviada al dispositivo via MQTT',
          oldConfig: 'Ver logs de MQTT',
          newConfig: updatedConfig,
          mqttTopic: `sites/${lugarId}/offices/${espacioId}/desired`
        },
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        data: { error: error.message },
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * 🧪 GET /gemelo-digital/test/:espacioId
   * Endpoint público para testing del gemelo digital
   */
  @Get('test/:espacioId')
  @Public()
  async testDigitalTwin(
    @Param('espacioId') espacioId: string
  ): Promise<{
    success: boolean;
    data: Record<string, unknown>;
    timestamp: string;
  }> {
    try {
      const digitalTwin = await this.gemeloDigitalService.getDigitalTwin(espacioId);
      
      return {
        success: true,
        data: digitalTwin,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        success: false,
        data: { error: error.message },
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * 📊 GET /gemelo-digital
   * Obtener resumen de todos los gemelos digitales por lugar
   */
  @Get()
  @Public()
  async getAllDigitalTwins(
    @Query('lugar_id') lugarId?: string
  ): Promise<DigitalTwinSummaryDto[]> {
    try {
      return await this.gemeloDigitalService.getAllDigitalTwinsSummary(lugarId);
    } catch (error) {
      this.logger.error(`Error obteniendo gemelos digitales: ${error.message}`);
      throw new HttpException(
        'Error al obtener lista de gemelos digitales',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 🎯 GET /gemelo-digital/:espacioId
   * Obtener estado completo de un gemelo digital específico
   */
  @Get(':espacioId')
  @Public()
  async getDigitalTwin(
    @Param('espacioId', ParseUUIDPipe) espacioId: string
  ): Promise<DigitalTwinResponseDto> {
    try {
      return await this.gemeloDigitalService.getDigitalTwinComplete(espacioId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error obteniendo gemelo digital ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener gemelo digital',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * ⚙️ PUT /gemelo-digital/:espacioId/config
   * Actualizar configuración deseada de un dispositivo
   */
  @Put(':espacioId/config')
  @Public()
  async updateDeviceConfig(
    @Param('espacioId', ParseUUIDPipe) espacioId: string,
    @Body() updateDto: UpdateDeviceConfigDto
  ): Promise<{ success: boolean; message: string; config: Record<string, unknown> }> {
    try {
      // Obtener el espacio para extraer el lugar_id
      const espacio = await this.getEspacioByIdUseCase.execute(espacioId);
      const lugar = await this.getLugarByIdUseCase.execute(espacio.lugarId);
      
      const updatedConfig = await this.gemeloDigitalService.updateDesiredState(
        espacioId,
        lugar.id,
        updateDto
      );

      this.logger.log(`Configuración actualizada para espacio ${espacioId}`);
      
      return {
        success: true,
        message: 'Configuración actualizada y enviada al dispositivo',
        config: { ...updatedConfig }
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error actualizando configuración ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al actualizar configuración del dispositivo',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 🔄 POST /gemelo-digital/:espacioId/sync
   * Forzar sincronización del dispositivo
   */
  @Post(':espacioId/sync')
  async forceSync(
    @Param('espacioId', ParseUUIDPipe) espacioId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.gemeloDigitalService.forceSyncDevice(espacioId);
      
      return {
        success: true,
        message: 'Comando de sincronización enviado al dispositivo'
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error forzando sync ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al sincronizar dispositivo',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 📋 GET /gemelo-digital/:espacioId/health
   * Obtener estado de salud del dispositivo
   */
  @Get(':espacioId/health')
  async getDeviceHealth(
    @Param('espacioId', ParseUUIDPipe) espacioId: string
  ): Promise<{
    espacioId: string;
    health: string;
    isOnline: boolean;
    isDivergent: boolean;
    lastReported?: Date;
    uptime?: string;
  }> {
    try {
      return await this.gemeloDigitalService.getDeviceHealth(espacioId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error obteniendo salud del dispositivo ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener estado del dispositivo',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}

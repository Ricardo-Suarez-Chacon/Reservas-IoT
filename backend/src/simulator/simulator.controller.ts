import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { SimulatorService, type CreateSimulatorDto, type SimulatorInfo } from './simulator.service';

@ApiTags('simulators')
@Controller('simulators')
export class SimulatorController {
  private readonly logger = new Logger(SimulatorController.name);

  constructor(private readonly simulatorService: SimulatorService) {}

  @Post('start')
  @ApiOperation({ 
    summary: 'Iniciar un nuevo simulador IoT',
    description: 'Crea y lanza un contenedor Docker con el simulador IoT para el lugar y espacio especificados'
  })
  @ApiBody({
    description: 'Datos del simulador a crear',
    schema: {
      type: 'object',
      properties: {
        lugarId: {
          type: 'string',
          example: 'LUGAR_A',
          description: 'Identificador del lugar'
        },
        espacioId: {
          type: 'string', 
          example: 'ESPACIO_1',
          description: 'Identificador del espacio'
        }
      },
      required: ['lugarId', 'espacioId']
    }
  })
  @ApiResponse({
    status: 201,
    description: 'Simulador creado exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'simulator-LUGAR_A-ESPACIO_1-1697234567890' },
            containerId: { type: 'string', example: 'abc123def456' },
            lugarId: { type: 'string', example: 'LUGAR_A' },
            espacioId: { type: 'string', example: 'ESPACIO_1' },
            status: { type: 'string', example: 'running' },
            startedAt: { type: 'string', format: 'date-time' }
          }
        },
        message: { type: 'string', example: 'Simulador iniciado exitosamente' }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor'
  })
  async startSimulator(@Body() createSimulatorDto: CreateSimulatorDto) {
    try {
      this.logger.log(`Starting simulator: ${JSON.stringify(createSimulatorDto)}`);

      // Validaciones básicas
      if (!createSimulatorDto.lugarId || !createSimulatorDto.espacioId) {
        throw new HttpException(
          'lugarId y espacioId son requeridos',
          HttpStatus.BAD_REQUEST
        );
      }

      const simulator = await this.simulatorService.createSimulator(createSimulatorDto);

      if (simulator.status === 'error') {
        throw new HttpException(
          `Error al crear simulador: ${simulator.error}`,
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      return {
        success: true,
        data: simulator,
        message: 'Simulador iniciado exitosamente'
      };

    } catch (error) {
      this.logger.error(`Error starting simulator: ${error.message}`);
      
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Error interno al iniciar el simulador',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post(':simulatorId/stop')
  @ApiOperation({ 
    summary: 'Detener un simulador IoT',
    description: 'Detiene el contenedor Docker del simulador especificado pero lo mantiene en la lista'
  })
  @ApiParam({
    name: 'simulatorId',
    description: 'ID del simulador a detener',
    example: 'simulator-LUGAR_A-ESPACIO_1-1697234567890'
  })
  @ApiResponse({
    status: 200,
    description: 'Simulador detenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Simulador detenido exitosamente' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Simulador no encontrado'
  })
  @ApiResponse({
    status: 500,
    description: 'Error al detener simulador'
  })
  async stopSimulator(@Param('simulatorId') simulatorId: string) {
    try {
      this.logger.log(`Stopping simulator: ${simulatorId}`);

      const success = await this.simulatorService.stopSimulator(simulatorId);

      if (!success) {
        throw new HttpException(
          'No se pudo detener el simulador',
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      return {
        success: true,
        message: 'Simulador detenido exitosamente'
      };

    } catch (error) {
      this.logger.error(`Error stopping simulator: ${error.message}`);

      if (error.message.includes('not found')) {
        throw new HttpException(
          'Simulador no encontrado',
          HttpStatus.NOT_FOUND
        );
      }

      throw new HttpException(
        'Error interno al detener el simulador',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post(':simulatorId/restart')
  @ApiOperation({ 
    summary: 'Reiniciar un simulador IoT',
    description: 'Reinicia un simulador previamente detenido usando el mismo contenedor'
  })
  @ApiParam({
    name: 'simulatorId',
    description: 'ID del simulador a reiniciar',
    example: 'simulator-LUGAR_A-ESPACIO_1-1697234567890'
  })
  @ApiResponse({
    status: 200,
    description: 'Simulador reiniciado exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Simulador reiniciado exitosamente' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Simulador no encontrado'
  })
  @ApiResponse({
    status: 500,
    description: 'Error al reiniciar simulador'
  })
  async restartSimulator(@Param('simulatorId') simulatorId: string) {
    try {
      this.logger.log(`Restarting simulator: ${simulatorId}`);

      const success = await this.simulatorService.restartSimulator(simulatorId);

      if (!success) {
        throw new HttpException(
          'No se pudo reiniciar el simulador',
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      return {
        success: true,
        message: 'Simulador reiniciado exitosamente'
      };

    } catch (error) {
      this.logger.error(`Error restarting simulator: ${error.message}`);

      if (error.message.includes('not found')) {
        throw new HttpException(
          'Simulador no encontrado',
          HttpStatus.NOT_FOUND
        );
      }

      throw new HttpException(
        'Error interno al reiniciar el simulador',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Delete(':simulatorId')
  @ApiOperation({ 
    summary: 'Eliminar un simulador IoT',
    description: 'Detiene, elimina el contenedor Docker y remueve el simulador de la lista'
  })
  @ApiParam({
    name: 'simulatorId',
    description: 'ID del simulador a eliminar',
    example: 'simulator-LUGAR_A-ESPACIO_1-1697234567890'
  })
  @ApiResponse({
    status: 200,
    description: 'Simulador eliminado exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Simulador eliminado exitosamente' }
      }
    }
  })
  @ApiResponse({
    status: 404,
    description: 'Simulador no encontrado'
  })
  @ApiResponse({
    status: 500,
    description: 'Error al eliminar simulador'
  })
  async deleteSimulator(@Param('simulatorId') simulatorId: string) {
    try {
      this.logger.log(`Deleting simulator: ${simulatorId}`);

      const success = await this.simulatorService.deleteSimulator(simulatorId);

      if (!success) {
        throw new HttpException(
          'No se pudo eliminar el simulador',
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      return {
        success: true,
        message: 'Simulador eliminado exitosamente'
      };

    } catch (error) {
      this.logger.error(`Error deleting simulator: ${error.message}`);

      if (error.message.includes('not found')) {
        throw new HttpException(
          'Simulador no encontrado',
          HttpStatus.NOT_FOUND
        );
      }

      throw new HttpException(
        'Error interno al eliminar el simulador',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get()
  @ApiOperation({ 
    summary: 'Listar todos los simuladores',
    description: 'Obtiene la lista completa de simuladores IoT con su estado actual'
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de simuladores obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              containerId: { type: 'string' },
              lugarId: { type: 'string' },
              espacioId: { type: 'string' },
              status: { type: 'string', enum: ['creating', 'running', 'stopped', 'error'] },
              startedAt: { type: 'string', format: 'date-time' },
              error: { type: 'string', nullable: true }
            }
          }
        },
        count: { type: 'number', example: 2 }
      }
    }
  })
  async listSimulators() {
    try {
      this.logger.log('Listing all simulators');

      const simulators = await this.simulatorService.listSimulators();

      return {
        success: true,
        data: simulators,
        count: simulators.length
      };

    } catch (error) {
      this.logger.error(`Error listing simulators: ${error.message}`);

      throw new HttpException(
        'Error interno al listar simuladores',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get(':simulatorId')
  @ApiOperation({ 
    summary: 'Obtener estado de un simulador específico',
    description: 'Obtiene información detallada y estado actual de un simulador específico'
  })
  @ApiParam({
    name: 'simulatorId',
    description: 'ID del simulador a consultar',
    example: 'simulator-LUGAR_A-ESPACIO_1-1697234567890'
  })
  @ApiResponse({
    status: 200,
    description: 'Información del simulador obtenida exitosamente'
  })
  @ApiResponse({
    status: 404,
    description: 'Simulador no encontrado'
  })
  async getSimulatorStatus(@Param('simulatorId') simulatorId: string) {
    try {
      this.logger.log(`Getting status for simulator: ${simulatorId}`);

      const simulator = await this.simulatorService.getSimulatorStatus(simulatorId);

      if (!simulator) {
        throw new HttpException(
          'Simulador no encontrado',
          HttpStatus.NOT_FOUND
        );
      }

      return {
        success: true,
        data: simulator
      };

    } catch (error) {
      this.logger.error(`Error getting simulator status: ${error.message}`);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Error interno al obtener estado del simulador',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('cleanup')
  @ApiOperation({
    summary: 'Limpiar simuladores huérfanos',
    description: 'Elimina contenedores de simuladores que no están corriendo'
  })
  @ApiResponse({
    status: 200,
    description: 'Limpieza completada exitosamente'
  })
  async cleanupSimulators() {
    try {
      this.logger.log('Cleaning up orphaned simulators');

      await this.simulatorService.cleanupOrphanedSimulators();

      return {
        success: true,
        message: 'Simuladores huérfanos limpiados exitosamente'
      };

    } catch (error) {
      this.logger.error(`Error during cleanup: ${error.message}`);

      throw new HttpException(
        'Error interno durante la limpieza',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
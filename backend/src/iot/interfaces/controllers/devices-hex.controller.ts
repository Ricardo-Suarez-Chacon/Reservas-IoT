import {
  Controller,
  Post,
  Put,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProcessTelemetryUseCase } from '../../application/use-cases/process-telemetry.use-case';
import { UpdateDeviceStateUseCase } from '../../application/use-cases/update-device-state.use-case';
import { UpdateDeviceConfigurationUseCase } from '../../application/use-cases/update-device-configuration.use-case';
import {
  ProcessTelemetryDto,
  UpdateDeviceConfigurationDto,
} from '../dtos/iot.dto';

/**
 * Controlador hexagonal para dispositivos IoT usando casos de uso
 * Actúa como adaptador de entrada (puerto de entrada) en la arquitectura hexagonal
 */
@Controller('iot/devices')
export class DevicesHexController {
  constructor(
    private readonly processTelemetryUseCase: ProcessTelemetryUseCase,
    private readonly updateDeviceStateUseCase: UpdateDeviceStateUseCase,
    private readonly updateDeviceConfigurationUseCase: UpdateDeviceConfigurationUseCase,
  ) {}

  @Post('telemetry')
  @HttpCode(HttpStatus.OK)
  async processTelemetry(@Body() processTelemetryDto: ProcessTelemetryDto) {
    const command = {
      espacioId: processTelemetryDto.espacioId,
      telemetryData: {
        co2: processTelemetryDto.co2,
        occupancy: processTelemetryDto.occupancy,
        temperature: processTelemetryDto.temperature,
        humidity: processTelemetryDto.humidity,
        ts: new Date(processTelemetryDto.ts),
      },
    };

    await this.processTelemetryUseCase.execute(command);

    return {
      message: 'Telemetry processed successfully',
      timestamp: new Date().toISOString(),
    };
  }

  @Put(':espacioId/configuration')
  @HttpCode(HttpStatus.OK)
  async updateDeviceConfiguration(
    @Param('espacioId') espacioId: string,
    @Body() updateConfigDto: UpdateDeviceConfigurationDto,
  ) {
    const command = {
      espacioId,
      configuration: updateConfigDto,
    };

    const result = await this.updateDeviceConfigurationUseCase.execute(command);

    return result;
  }

  @Post(':espacioId/reported-state')
  @HttpCode(HttpStatus.OK)
  async updateReportedState(
    @Param('espacioId') espacioId: string,
    @Body()
    reportedState: {
      samplingIntervalSec?: number;
      firmwareVersion?: string;
      ts: string;
    },
  ) {
    const command = {
      espacioId,
      reportedState: {
        ...reportedState,
        ts: new Date(reportedState.ts),
      },
    };

    const result = await this.updateDeviceStateUseCase.execute(command);

    return result;
  }
}

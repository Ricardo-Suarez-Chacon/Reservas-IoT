import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DeviceDomainService } from '../../domain/services/device-domain.service';
import type { IDeviceDesiredRepository } from '../../domain/repositories/device-desired.repository.interface';
import { DEVICE_DESIRED_REPOSITORY_TOKEN } from '../../domain/repositories/device-desired.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../../booking/domain/repositories/espacio.repository.interface';
import type { IEspacioRepository } from '../../../booking/domain/repositories/espacio.repository.interface';
import { DeviceDesired } from '../../domain/entities/device-desired.entity';

export interface UpdateDeviceConfigurationCommand {
  espacioId: string;
  configuration: {
    samplingIntervalSec?: number;
    co2AlertThreshold?: number;
  };
}

/**
 * Caso de uso para actualizar la configuración deseada de un dispositivo
 */
@Injectable()
export class UpdateDeviceConfigurationUseCase {
  constructor(
    @Inject(DEVICE_DESIRED_REPOSITORY_TOKEN)
    private readonly deviceDesiredRepository: IDeviceDesiredRepository,
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    private readonly deviceDomainService: DeviceDomainService,
  ) {}

  async execute(
    command: UpdateDeviceConfigurationCommand,
  ): Promise<DeviceDesired> {
    const { espacioId, configuration } = command;

    // 1. Verificar que el espacio existe
    const espacio = await this.espacioRepository.findOne(espacioId);
    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    // 2. Validar la configuración
    if (!this.deviceDomainService.validateDesiredConfiguration(configuration)) {
      throw new NotFoundException('Configuración inválida');
    }

    // 3. Obtener configuración actual si existe
    const currentConfig =
      await this.deviceDesiredRepository.findByEspacio(espacioId);

    // 4. Generar nueva configuración
    const newConfiguration =
      this.deviceDomainService.generateDesiredConfiguration(
        currentConfig || undefined,
        configuration,
      );

    // 5. Guardar la configuración
    const deviceConfig = {
      espacioId,
      ...newConfiguration,
    };

    return await this.deviceDesiredRepository.upsert(deviceConfig);
  }
}

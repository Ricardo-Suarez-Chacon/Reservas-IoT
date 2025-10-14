import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DeviceReportedData } from '../../interfaces/dtos/iot.dto';
import { DeviceDomainService } from '../../domain/services/device-domain.service';
import type { IDeviceReportedRepository } from '../../domain/repositories/device-reported.repository.interface';
import { DEVICE_REPORTED_REPOSITORY_TOKEN } from '../../domain/repositories/device-reported.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../../booking/domain/repositories/espacio.repository.interface';
import type { IEspacioRepository } from '../../../booking/domain/repositories/espacio.repository.interface';
import { DeviceReported } from '../../domain/entities/device-reported.entity';

export interface UpdateDeviceStateCommand {
  espacioId: string;
  reportedState: {
    samplingIntervalSec?: number;
    firmwareVersion?: string;
    ts: Date;
  };
}

/**
 * Caso de uso para actualizar el estado reportado de un dispositivo
 */
@Injectable()
export class UpdateDeviceStateUseCase {
  constructor(
    @Inject(DEVICE_REPORTED_REPOSITORY_TOKEN)
    private readonly deviceReportedRepository: IDeviceReportedRepository,
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    private readonly deviceDomainService: DeviceDomainService,
  ) {}

  async execute(command: UpdateDeviceStateCommand): Promise<DeviceReported> {
    const { espacioId, reportedState } = command;

    // 1. Verificar que el espacio existe
    const espacio = await this.espacioRepository.findOne(espacioId);
    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    // 2. Validar el estado reportado
    if (!this.deviceDomainService.validateReportedState(reportedState)) {
      throw new NotFoundException('Estado reportado inválido');
    }

    // 3. Crear el estado reportado directamente
    const deviceState: Partial<DeviceReported> = {
      espacioId,
      samplingIntervalSec: reportedState.samplingIntervalSec,
      firmwareVersion: reportedState.firmwareVersion,
      ts: reportedState.ts,
    };

    return await this.deviceReportedRepository.upsert(deviceState);
  }
}

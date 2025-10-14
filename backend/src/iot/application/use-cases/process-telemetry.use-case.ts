import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { AlertaDomainService } from '../../domain/services/alerta-domain.service';
import type { IAlertaRepository } from '../../domain/repositories/alerta.repository.interface';
import { ALERTA_REPOSITORY_TOKEN } from '../../domain/repositories/alerta.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../../booking/domain/repositories/espacio.repository.interface';
import type { IEspacioRepository } from '../../../booking/domain/repositories/espacio.repository.interface';
import { Alerta, AlertaKind } from '../../domain/entities/alerta.entity';

export interface ProcessTelemetryCommand {
  espacioId: string;
  telemetryData: {
    co2?: number;
    occupancy?: number;
    temperature?: number;
    humidity?: number;
    ts: Date;
  };
}

/**
 * Caso de uso para procesar datos de telemetría y generar alertas
 */
@Injectable()
export class ProcessTelemetryUseCase {
  constructor(
    @Inject(ALERTA_REPOSITORY_TOKEN)
    private readonly alertaRepository: IAlertaRepository,
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    private readonly alertaDomainService: AlertaDomainService,
  ) {}

  async execute(command: ProcessTelemetryCommand): Promise<void> {
    const { espacioId, telemetryData } = command;

    // 1. Verificar que el espacio existe
    const espacio = await this.espacioRepository.findOne(espacioId);
    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    // 2. Procesar alertas de CO2 si están disponibles
    if (telemetryData.co2 !== undefined) {
      await this.processco2Alert(
        espacioId,
        telemetryData.co2,
        telemetryData.ts,
      );
    }

    // 3. Procesar alertas de ocupación si están disponibles
    if (telemetryData.occupancy !== undefined) {
      await this.processOccupancyAlert(
        espacioId,
        telemetryData.occupancy,
        telemetryData.ts,
      );
    }
  }

  private async processco2Alert(
    espacioId: string,
    co2Value: number,
    timestamp: Date,
  ): Promise<void> {
    const CO2_THRESHOLD = 1000; // PPM - esto debería venir de la configuración del espacio

    // Verificar si existe una alerta activa de CO2
    const existingAlert =
      await this.alertaRepository.findActiveByEspacioAndKind(
        espacioId,
        AlertaKind.CO2,
      );

    // Determinar si debe crear una nueva alerta
    if (
      this.alertaDomainService.shouldCreateAlert(
        AlertaKind.CO2,
        co2Value,
        CO2_THRESHOLD,
        existingAlert || undefined,
      )
    ) {
      const metadata = this.alertaDomainService.createAlertMetadata(
        AlertaKind.CO2,
        CO2_THRESHOLD,
        co2Value,
      );

      await this.alertaRepository.create({
        espacioId,
        kind: AlertaKind.CO2,
        startedAt: timestamp,
        metaJson: metadata,
      });
    }

    // Determinar si debe resolver una alerta existente
    if (
      existingAlert &&
      this.alertaDomainService.shouldResolveAlert(
        AlertaKind.CO2,
        co2Value,
        CO2_THRESHOLD,
        existingAlert,
      )
    ) {
      await this.alertaRepository.resolve(existingAlert.id, timestamp);
    }
  }

  private async processOccupancyAlert(
    espacioId: string,
    occupancy: number,
    timestamp: Date,
  ): Promise<void> {
    const MAX_OCCUPANCY = 10; // Esto debería venir de la configuración del espacio

    // Verificar alerta de ocupación máxima
    const existingMaxAlert =
      await this.alertaRepository.findActiveByEspacioAndKind(
        espacioId,
        AlertaKind.OCCUPANCY_MAX,
      );

    if (
      this.alertaDomainService.shouldCreateAlert(
        AlertaKind.OCCUPANCY_MAX,
        occupancy,
        MAX_OCCUPANCY,
        existingMaxAlert || undefined,
      )
    ) {
      const metadata = this.alertaDomainService.createAlertMetadata(
        AlertaKind.OCCUPANCY_MAX,
        MAX_OCCUPANCY,
        occupancy,
      );

      await this.alertaRepository.create({
        espacioId,
        kind: AlertaKind.OCCUPANCY_MAX,
        startedAt: timestamp,
        metaJson: metadata,
      });
    }

    if (
      existingMaxAlert &&
      this.alertaDomainService.shouldResolveAlert(
        AlertaKind.OCCUPANCY_MAX,
        occupancy,
        MAX_OCCUPANCY,
        existingMaxAlert,
      )
    ) {
      await this.alertaRepository.resolve(existingMaxAlert.id, timestamp);
    }

    // TODO: Verificar alerta de ocupación inesperada
    // Esto requeriría verificar si hay reservas activas en este momento
  }
}

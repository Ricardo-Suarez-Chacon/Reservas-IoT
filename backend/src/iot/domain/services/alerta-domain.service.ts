import { Injectable } from '@nestjs/common';
import { Alerta, AlertaKind } from '../entities/alerta.entity';
import { AlertMetadata } from '../../interfaces/dtos/iot.dto';

/**
 * Servicio de dominio para validaciones y lógica de negocio de Alertas
 * Contiene lógica de negocio pura sin dependencias externas
 */
@Injectable()
export class AlertaDomainService {
  /**
   * Valida si una alerta debe ser creada basada en las reglas de negocio
   */
  shouldCreateAlert(
    kind: AlertaKind,
    currentValue: number,
    threshold: number,
    existingAlert?: Alerta,
  ): boolean {
    // Si ya existe una alerta activa del mismo tipo, no crear otra
    if (existingAlert && !existingAlert.resolvedAt) {
      return false;
    }

    // Aplicar reglas específicas por tipo de alerta
    switch (kind) {
      case AlertaKind.CO2:
        return currentValue > threshold; // CO2 por encima del umbral
      case AlertaKind.OCCUPANCY_MAX:
        return currentValue > threshold; // Ocupación máxima excedida
      case AlertaKind.OCCUPANCY_UNEXPECTED:
        return currentValue > 0; // Ocupación cuando no debería haber
      default:
        return false;
    }
  }

  /**
   * Valida si una alerta debe ser resuelta basada en las reglas de negocio
   */
  shouldResolveAlert(
    kind: AlertaKind,
    currentValue: number,
    threshold: number,
    alert: Alerta,
  ): boolean {
    // Solo resolver alertas que estén activas
    if (alert.resolvedAt) {
      return false;
    }

    // Aplicar reglas específicas por tipo de alerta
    switch (kind) {
      case AlertaKind.CO2:
        return currentValue <= threshold * 0.9; // Histéresis del 10%
      case AlertaKind.OCCUPANCY_MAX:
        return currentValue <= threshold * 0.9; // Histéresis del 10%
      case AlertaKind.OCCUPANCY_UNEXPECTED:
        return currentValue === 0; // Sin ocupación
      default:
        return false;
    }
  }

  /**
   * Calcula el tiempo de duración de una alerta
   */
  calculateAlertDuration(alert: Alerta): number {
    const endTime = alert.resolvedAt || new Date();
    return endTime.getTime() - alert.startedAt.getTime();
  }

  /**
   * Determina la severidad de una alerta basada en su duración y tipo
   */
  getAlertSeverity(alert: Alerta): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    const durationMinutes = this.calculateAlertDuration(alert) / (1000 * 60);

    switch (alert.kind) {
      case AlertaKind.CO2:
        if (durationMinutes > 60) return 'CRITICAL';
        if (durationMinutes > 30) return 'HIGH';
        if (durationMinutes > 10) return 'MEDIUM';
        return 'LOW';

      case AlertaKind.OCCUPANCY_MAX:
        if (durationMinutes > 30) return 'HIGH';
        if (durationMinutes > 15) return 'MEDIUM';
        return 'LOW';

      case AlertaKind.OCCUPANCY_UNEXPECTED:
        if (durationMinutes > 15) return 'MEDIUM';
        return 'LOW';

      default:
        return 'LOW';
    }
  }

  /**
   * Valida si los parámetros de una alerta son válidos
   */
  validateAlertParameters(
    kind: AlertaKind,
    threshold: number,
    value: number,
  ): boolean {
    if (threshold < 0 || value < 0) {
      return false;
    }

    switch (kind) {
      case AlertaKind.CO2:
        return threshold >= 400 && threshold <= 5000; // PPM válidos para CO2
      case AlertaKind.OCCUPANCY_MAX:
      case AlertaKind.OCCUPANCY_UNEXPECTED:
        return threshold >= 0 && Number.isInteger(threshold); // Personas enteras
      default:
        return false;
    }
  }

  /**
   * Crea metadata para una alerta basada en el tipo y valores
   */
  createAlertMetadata(
    kind: AlertaKind,
    threshold: number,
    currentValue: number,
    additionalData?: Record<string, unknown>,
  ): AlertMetadata {
    const baseMetadata: AlertMetadata = {
      threshold,
      currentValue,
      timestamp: new Date().toISOString(),
      alertType: kind,
    };

    switch (kind) {
      case AlertaKind.CO2:
        return {
          ...baseMetadata,
          unit: 'ppm',
          additionalInfo: {
            healthRisk: currentValue > 1000 ? 'HIGH' : 'MEDIUM',
            ...additionalData,
          },
        };

      case AlertaKind.OCCUPANCY_MAX:
        return {
          ...baseMetadata,
          unit: 'personas',
          additionalInfo: {
            overcapacityPercentage: Math.round(
              ((currentValue - threshold) / threshold) * 100,
            ),
            ...additionalData,
          },
        };

      case AlertaKind.OCCUPANCY_UNEXPECTED:
        return {
          ...baseMetadata,
          unit: 'personas',
          additionalInfo: {
            unexpectedCount: currentValue,
            ...additionalData,
          },
        };

      default:
        return baseMetadata;
    }
  }
}

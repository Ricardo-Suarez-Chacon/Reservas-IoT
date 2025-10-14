import { Injectable } from '@nestjs/common';
import {
  TelemetryData,
  NormalizedTelemetryData,
} from '../../interfaces/dtos/iot.dto';
import { DeviceReported } from '../entities/device-reported.entity';
import { DeviceDesired } from '../entities/device-desired.entity';

/**
 * Servicio de dominio para lógica de negocio del Gemelo Digital
 * Contiene reglas de negocio puras sin dependencias externas
 */
@Injectable()
export class DeviceDomainService {
  /**
   * Valida si la configuración deseada es válida
   */
  validateDesiredConfiguration(desired: Partial<DeviceDesired>): boolean {
    if (desired.samplingIntervalSec !== undefined) {
      // Intervalo debe estar entre 10 segundos y 1 hora
      if (
        desired.samplingIntervalSec < 10 ||
        desired.samplingIntervalSec > 3600
      ) {
        return false;
      }
    }

    if (desired.co2AlertThreshold !== undefined) {
      // Umbral de CO2 debe estar entre 400 y 5000 PPM
      if (desired.co2AlertThreshold < 400 || desired.co2AlertThreshold > 5000) {
        return false;
      }
    }

    return true;
  }

  /**
   * Valida si el estado reportado es coherente
   */
  validateReportedState(reported: Partial<DeviceReported>): boolean {
    if (reported.samplingIntervalSec !== undefined) {
      if (
        reported.samplingIntervalSec < 1 ||
        reported.samplingIntervalSec > 7200
      ) {
        return false;
      }
    }

    if (reported.firmwareVersion) {
      // Validar formato de versión (ejemplo: 1.2.3)
      const versionRegex = /^\d+\.\d+\.\d+$/;
      if (!versionRegex.test(reported.firmwareVersion)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Determina si un dispositivo está obsoleto basado en el último reporte
   */
  isDeviceStale(
    reported: DeviceReported,
    thresholdMinutes: number = 15,
  ): boolean {
    const now = new Date();
    const lastReport = new Date(reported.ts);
    const diffMinutes = (now.getTime() - lastReport.getTime()) / (1000 * 60);

    return diffMinutes > thresholdMinutes;
  }

  /**
   * Calcula la diferencia entre configuración deseada y reportada
   */
  calculateConfigurationDrift(
    desired: DeviceDesired,
    reported: DeviceReported,
  ): {
    hasDrift: boolean;
    differences: string[];
  } {
    const differences: string[] = [];

    if (desired.samplingIntervalSec !== reported.samplingIntervalSec) {
      differences.push(
        `samplingIntervalSec: desired ${desired.samplingIntervalSec}, reported ${reported.samplingIntervalSec}`,
      );
    }

    return {
      hasDrift: differences.length > 0,
      differences,
    };
  }

  /**
   * Genera la próxima configuración a enviar al dispositivo
   */
  generateDesiredConfiguration(
    current?: DeviceDesired,
    updates?: Partial<DeviceDesired>,
  ): Partial<DeviceDesired> {
    const defaultConfig = {
      samplingIntervalSec: 60,
      co2AlertThreshold: 1000,
    };

    const baseConfig = current
      ? {
          samplingIntervalSec: current.samplingIntervalSec,
          co2AlertThreshold: current.co2AlertThreshold,
        }
      : defaultConfig;

    return {
      ...baseConfig,
      ...updates,
    };
  }

  /**
   * Determina el estado de salud del dispositivo
   */
  getDeviceHealthStatus(
    reported: DeviceReported,
  ): 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'OFFLINE' {
    const now = new Date();
    const lastReport = new Date(reported.ts);
    const minutesSinceLastReport =
      (now.getTime() - lastReport.getTime()) / (1000 * 60);

    if (minutesSinceLastReport > 60) {
      return 'OFFLINE';
    }

    if (minutesSinceLastReport > 30) {
      return 'CRITICAL';
    }

    if (minutesSinceLastReport > 15) {
      return 'WARNING';
    }

    return 'HEALTHY';
  }

  /**
   * Valida si los datos de telemetría son consistentes
   */
  validateTelemetryData(data: TelemetryData): boolean {
    // Validar estructura básica
    if (!data || typeof data !== 'object') {
      return false;
    }

    // Validar campos requeridos
    const requiredFields = ['espacioId', 'ts'];
    for (const field of requiredFields) {
      if (!(field in data)) {
        return false;
      }
    }

    // Validar timestamp
    const timestamp = new Date(data.ts);
    if (isNaN(timestamp.getTime())) {
      return false;
    }

    // Validar que no sea un timestamp del futuro
    if (timestamp > new Date()) {
      return false;
    }

    // Validar que no sea demasiado viejo (más de 24 horas)
    const hoursSinceTimestamp =
      (new Date().getTime() - timestamp.getTime()) / (1000 * 60 * 60);
    if (hoursSinceTimestamp > 24) {
      return false;
    }

    return true;
  }

  /**
   * Procesa y normaliza datos de telemetría
   */
  normalizeTelemetryData(rawData: TelemetryData): NormalizedTelemetryData {
    const normalized: NormalizedTelemetryData = {
      ts: new Date(rawData.ts).toISOString(),
      co2: Math.round(rawData.co2_ppm),
      temperature: Math.round(rawData.temp_c * 10) / 10, // 1 decimal
      occupancy: Math.round(rawData.occupancy),
    };

    // Añadir humidity si está presente (usando humidity_pct según documentación)
    if (rawData.humidity_pct !== undefined) {
      normalized.humidity = Math.round(rawData.humidity_pct);
    }

    return normalized;
  }
}

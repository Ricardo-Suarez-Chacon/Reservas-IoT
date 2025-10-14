import {
  IsUUID,
  IsNumber,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { AlertaKind } from '../../domain/entities/alerta.entity';

// ===== TIPOS DE TELEMETRÍA =====

/**
 * Datos de telemetría crudos desde MQTT según documentación
 */
export interface TelemetryData {
  espacioId?: string; // Puede estar presente en algunos casos
  ts: string | number;
  temp_c: number;
  humidity_pct: number;
  co2_ppm: number;
  occupancy: number;
  power_w: number;
}

/**
 * Datos de telemetría normalizados para procesamiento interno
 */
export interface NormalizedTelemetryData {
  espacioId?: string; // Puede estar presente
  ts: string;
  co2: number;
  temperature: number;
  occupancy: number;
  humidity?: number;
}

/**
 * Datos de estado de dispositivo reportados
 */
export interface DeviceReportedData {
  espacioId: string;
  samplingIntervalSec: number;
  firmwareVersion: string;
  ts: Date; // Fecha como objeto Date para la entidad
}

// ===== DTOs DE CONFIGURACIÓN =====

/**
 * DTO para actualizar configuración de dispositivo
 */
export interface UpdateDeviceConfigDto {
  samplingIntervalSec?: number;
  co2AlertThreshold?: number;
  temperatureMax?: number;
  firmwareVersion?: string;
}

/**
 * DTO para respuesta del estado completo del gemelo digital
 */
export interface DigitalTwinResponseDto {
  espacioId: string;
  espacio?: {
    nombre: string;
    capacidad: number;
  };
  desired: {
    samplingIntervalSec: number;
    co2AlertThreshold: number;
  };
  reported?: {
    samplingIntervalSec: number;
    firmwareVersion: string;
    lastReported: Date;
  } | null;
  status: {
    isOnline: boolean;
    isDivergent: boolean;
    lastSync?: Date;
    health: 'healthy' | 'warning' | 'error' | 'offline';
  };
  metrics?: {
    uptimePercent?: number;
    lastTelemetry?: Date;
    messageCount24h?: number;
  };
}

/**
 * DTO para listar múltiples gemelos digitales
 */
export interface DigitalTwinSummaryDto {
  espacioId: string;
  espacioNombre: string;
  status: 'healthy' | 'warning' | 'error' | 'offline';
  isDivergent: boolean;
  lastReported?: Date;
  co2AlertThreshold: number;
  samplingIntervalSec: number;
}

// ===== TIPOS DE METADATA DE ALERTAS =====

/**
 * Metadata base para alertas
 */
export interface AlertMetadata extends Record<string, unknown> {
  threshold: number;
  currentValue: number;
  timestamp: string;
  alertType: AlertaKind;
  value?: number; // Para compatibilidad con uso actual
  unit?: string; // Unidad de medida
  additionalInfo?: Record<string, unknown>;
}

/**
 * Metadata específica para alertas de CO2
 */
export interface Co2AlertMetadata extends AlertMetadata {
  alertType: AlertaKind.CO2;
  unit: 'ppm';
}

/**
 * Metadata específica para alertas de ocupación
 */
export interface OccupancyAlertMetadata extends AlertMetadata {
  alertType: AlertaKind.OCCUPANCY_MAX | AlertaKind.OCCUPANCY_UNEXPECTED;
  maxCapacity: number;
}

/**
 * Union type para todos los tipos de metadata
 */
export type AlertMetadataUnion =
  | Co2AlertMetadata
  | OccupancyAlertMetadata
  | AlertMetadata;

/**
 * Tipo simplificado para crear metadata de alertas
 */
export interface SimpleAlertMetadata {
  value: number;
  threshold: number;
  [key: string]: unknown;
}

export class ProcessTelemetryDto {
  @IsUUID()
  espacioId: string;

  @IsOptional()
  @IsNumber()
  co2?: number;

  @IsOptional()
  @IsNumber()
  occupancy?: number;

  @IsOptional()
  @IsNumber()
  temperature?: number;

  @IsOptional()
  @IsNumber()
  humidity?: number;

  @IsDateString()
  ts: string;
}

export class UpdateDeviceConfigurationDto {
  @IsOptional()
  @IsNumber()
  samplingIntervalSec?: number;

  @IsOptional()
  @IsNumber()
  co2AlertThreshold?: number;
}

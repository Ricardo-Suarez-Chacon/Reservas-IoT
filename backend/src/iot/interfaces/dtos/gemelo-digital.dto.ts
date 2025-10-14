/**
 * 🤖 DTOs para el controlador de Gemelo Digital
 * 
 * Define estructuras de datos para las operaciones del gemelo digital
 */

import { IsNumber, IsOptional, IsString, IsBoolean, IsUUID } from 'class-validator';

/**
 * DTO para actualizar configuración de dispositivo
 */
export class UpdateDeviceConfigDto {
  @IsOptional()
  @IsNumber()
  samplingIntervalSec?: number;

  @IsOptional()
  @IsNumber()
  co2AlertThreshold?: number;

  @IsOptional()
  @IsNumber()
  temperatureMax?: number;

  @IsOptional()
  @IsNumber()
  humidityMax?: number;

  @IsOptional()
  @IsBoolean()
  enableAlerts?: boolean;

  @IsOptional()
  @IsString()
  firmwareVersion?: string;
}

/**
 * DTO para respuesta de test de actualización
 */
export interface TestUpdateResponseDto {
  success: boolean;
  data: {
    espacioId: string;
    configUpdated: UpdateDeviceConfigDto;
    timestamp: string;
    status: string;
  };
  timestamp: string;
}

/**
 * DTO para respuesta de configuración
 */
export interface ConfigurationResponseDto {
  success: boolean;
  message: string;
  config: {
    espacioId: string;
    samplingIntervalSec: number;
    co2AlertThreshold: number;
    temperatureMax?: number;
    humidityMax?: number;
    enableAlerts?: boolean;
  };
}

/**
 * DTO para estado del gemelo digital
 */
export interface DigitalTwinStateDto {
  espacioId: string;
  desired: UpdateDeviceConfigDto;
  reported?: {
    samplingIntervalSec: number;
    firmwareVersion: string;
    lastReported: Date;
    batteryLevel?: number;
    signalStrength?: number;
  };
  status: {
    isOnline: boolean;
    isDivergent: boolean;
    lastSync?: Date;
    health: 'healthy' | 'warning' | 'error' | 'offline';
  };
}
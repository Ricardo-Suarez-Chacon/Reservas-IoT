/**
 * 🔧 Tipos para configuración de dispositivos IoT
 * 
 * Define estructuras de datos para la configuración y estado
 * de dispositivos en el sistema IoT.
 */

/**
 * Configuración deseada para dispositivos IoT
 */
export interface DeviceDesiredConfig {
  samplingIntervalSec: number;
  co2AlertThreshold: number;
  temperatureMax?: number;
  humidityMax?: number;
  enableAlerts?: boolean;
}

/**
 * Estado reportado por dispositivos IoT
 */
export interface DeviceReportedState {
  samplingIntervalSec: number;
  firmwareVersion: string;
  lastReported: Date;
  batteryLevel?: number;
  signalStrength?: number;
}

/**
 * Datos de telemetría del dispositivo
 */
export interface DeviceTelemetryData {
  espacioId: string;
  co2: number;
  temperature: number;
  occupancy: number;
  humidity?: number;
  timestamp: Date;
  deviceId?: string;
}

/**
 * Estado completo del dispositivo
 */
export interface DeviceStatus {
  isOnline: boolean;
  isDivergent: boolean;
  lastSync?: Date;
  health: 'healthy' | 'warning' | 'error' | 'offline';
  uptimePercent?: number;
  messageCount24h?: number;
}
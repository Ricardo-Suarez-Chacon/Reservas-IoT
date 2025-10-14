/**
 * 📊 Tipos para payloads de mensajería MQTT
 * 
 * Define estructuras específicas para diferentes tipos de mensajes
 * en el sistema de messaging.
 */

/**
 * Payload para mensajes de telemetría
 */
export interface TelemetryPayload {
  espacioId: string;
  co2: number;
  temperature: number;
  occupancy: number;
  humidity?: number;
  timestamp: string;
  deviceId?: string;
  metadata?: {
    firmwareVersion?: string;
    batteryLevel?: number;
    signalStrength?: number;
  };
}

/**
 * Payload para mensajes de configuración
 */
export interface ConfigurationPayload {
  espacioId: string;
  config: {
    samplingIntervalSec: number;
    co2AlertThreshold: number;
    temperatureMax?: number;
    humidityMax?: number;
  };
  timestamp: string;
  requestId?: string;
}

/**
 * Payload para mensajes de estado
 */
export interface StatusPayload {
  espacioId: string;
  status: 'online' | 'offline' | 'error';
  timestamp: string;
  details?: {
    firmwareVersion?: string;
    lastReboot?: string;
    errorCode?: string;
    errorMessage?: string;
  };
}

/**
 * Payload para mensajes de alerta
 */
export interface AlertPayload {
  espacioId: string;
  alertType: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  value: number;
  threshold: number;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

/**
 * Union type para todos los payloads
 */
export type MqttPayload = 
  | TelemetryPayload 
  | ConfigurationPayload 
  | StatusPayload 
  | AlertPayload
  | Record<string, unknown>;
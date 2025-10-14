/**
 * 🔔 Tipos para procesamiento de alertas
 * 
 * Define estructuras para el procesamiento de alertas IoT
 */

/**
 * Configuración del gemelo digital para alertas
 */
export interface AlertaConfig {
  espacioId?: string;
  desired: {
    co2AlertThreshold: number;
    temperatureMax?: number;
    humidityMax?: number;
  };
  reported?: {
    samplingIntervalSec: number;
    firmwareVersion: string;
    lastReported?: Date;
  } | null;
}

/**
 * Información básica del espacio para alertas
 */
export interface EspacioInfo {
  id?: string;
  nombre?: string;
  capacidad: number;
  lugarId?: string;
}

/**
 * Metadata específica para alertas
 */
export interface AlertaMetadata extends Record<string, unknown> {
  value: number;
  threshold: number;
  timestamp: string;
  alertType: string;
  currentValue?: number;
  espacioNombre?: string;
  lugarId?: string;
  unit?: string;
  deviation?: number;
  currentHour?: number;
  isBusinessHours?: boolean;
}
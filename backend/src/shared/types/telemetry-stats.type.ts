/**
 * 📊 Tipos para agregaciones de telemetría
 * 
 * Define estructuras para cálculos estadísticos de datos telémétricos
 */

/**
 * Datos brutos de telemetría recibidos
 */
export interface RawTelemetryData {
  co2_ppm: number;
  temp_c: number;
  humidity_pct: number;
  occupancy: number;
  power_w?: number;
  timestamp: Date;
  espacio_id?: string;
}

/**
 * Agregaciones calculadas del buffer
 */
export interface BufferAggregations {
  avgCo2: number;
  avgTemperature: number;
  avgHumidity: number;
  maxOccupancy: number;
  minOccupancy: number;
  avgPower?: number;
  totalReadings: number;
  periodStart: Date;
  periodEnd: Date;
}

/**
 * Estadísticas por espacio
 */
export interface EspacioStats {
  espacioId: string;
  espacioNombre?: string;
  avgCo2: number;
  avgTemperature: number;
  avgHumidity: number;
  maxOccupancy: number;
  avgOccupancy: number;
  totalMediciones: number;
}

/**
 * Resumen de lugar con estadísticas
 */
export interface LugarStatsResumen {
  lugarId: string;
  lugarNombre: string;
  totalEspacios: number;
  espaciosActivos: number;
  promedios: {
    co2: number;
    temperature: number;
    humidity: number;
    occupancy: number;
  };
  espacios: EspacioStats[];
}
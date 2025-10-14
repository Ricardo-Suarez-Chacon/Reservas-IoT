/**
 * 📊 Tipos para datos del dashboard IoT
 * 
 * Define estructuras para el resumen y datos del dashboard
 */

/**
 * Resumen de telemetría para un lugar
 */
export interface TelemetryResumen {
  promedios: {
    co2: number;
    temperature: number;
    occupancy: number;
    humidity?: number;
  };
  maximos: {
    co2: number;
    temperature: number;
    occupancy: number;
    humidity?: number;
  };
  minimos: {
    co2: number;
    temperature: number;
    occupancy: number;
    humidity?: number;
  };
  totalMediciones: number;
  periodoInicio: Date;
  periodoFin: Date;
}

/**
 * Información básica de un lugar para dashboard
 */
export interface LugarDashboardInfo {
  id: string;
  nombre: string;
  pais: string;
  ciudad: string;
  tipoEdificacion?: string;
  totalEspacios: number;
  espaciosOnline: number;
  ubicacion?: {
    lat?: number;
    lon?: number;
  };
}

/**
 * Información de espacio para dashboard
 */
export interface EspacioDashboardInfo {
  id: string;
  nombre: string;
  capacidad: number;
  status: 'online' | 'offline' | 'warning';
  ultimaTelemetria?: Date;
  co2Actual?: number;
  temperaturaActual?: number;
  ocupacionActual?: number;
  alertasActivas: number;
  telemetria?: {
    latestOccupancy?: number;
    latestCo2Ppm?: number;
    timestampAgregacion?: Date;
  };
}

/**
 * Datos completos del dashboard
 */
export interface DashboardData {
  lugar: LugarDashboardInfo;
  espacios: EspacioDashboardInfo[];
  alertasRecientes: Array<{
    id: string;
    tipo: string;
    espacioId: string;
    espacioNombre: string;
    severity: string;
    mensaje: string;
    fechaCreacion: Date;
    kind?: string;
    startedAt?: Date;
    resolvedAt?: Date;
  }>;
  telemetriaResumen: TelemetryResumen;
}
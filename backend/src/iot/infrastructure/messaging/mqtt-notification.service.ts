import { Injectable, Logger, Inject } from '@nestjs/common';
import type { IMessageBroker } from '../../../shared/interfaces/message-broker.interface';
import { MESSAGE_BROKER_TOKEN } from '../../../shared/interfaces/message-broker.interface';
import { Alerta } from '../../domain/entities/alerta.entity';
import { TelemetryAggregations } from '../../domain/entities/telemetry-aggregation.entity';
import type { DashboardData, EspacioDashboardInfo } from '../../../shared/types/dashboard.type';

/**
 * 📡 Servicio de notificaciones MQTT para Frontend
 * Publica eventos en tópicos estructurados para consumo del frontend
 */
@Injectable()
export class MqttNotificationService {
  private readonly logger = new Logger(MqttNotificationService.name);

  constructor(
    @Inject(MESSAGE_BROKER_TOKEN)
    private readonly messageBroker: IMessageBroker,
  ) {}

  // --- ALERTAS ---

  /**
   * 🚨 Publica nueva alerta a nivel lugar (agregado) y espacio (específico)
   */
  async publishNewAlert(alert: Alerta): Promise<void> {
    try {
      const alertPayload = this.buildAlertPayload(alert);
      
      // Nivel lugar (para dashboard general)
      await this.messageBroker.publish(
        `frontend/${alert.lugarId}/alerts/all/new`,
        alertPayload,
        { qos: 1, retain: false }
      );

      // Nivel espacio (para vista específica)
      await this.messageBroker.publish(
        `frontend/${alert.lugarId}/alerts/${alert.espacioId}/new`,
        alertPayload,
        { qos: 1, retain: false }
      );

      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.log(`🚨 Alerta publicada: ${alert.kind} en espacio ${alert.espacioId}`);
      }
    } catch (error) {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.error(`Error publicando alerta: ${error.message}`);
      }
    }
  }

  /**
   * ✅ Publica alerta resuelta
   */
  async publishResolvedAlert(alert: Alerta): Promise<void> {
    try {
      const alertPayload = this.buildAlertPayload(alert, true);
      
      // Nivel lugar
      await this.messageBroker.publish(
        `frontend/${alert.lugarId}/alerts/all/resolved`,
        alertPayload,
        { qos: 1, retain: false }
      );

      // Nivel espacio
      await this.messageBroker.publish(
        `frontend/${alert.lugarId}/alerts/${alert.espacioId}/resolved`,
        alertPayload,
        { qos: 1, retain: false }
      );

      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.log(`✅ Alerta resuelta publicada: ${alert.kind} en espacio ${alert.espacioId}`);
      }
    } catch (error) {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.error(`Error publicando alerta resuelta: ${error.message}`);
      }
    }
  }

  // --- TELEMETRÍA ---

  /**
   * 📊 Publica telemetría en tiempo real por espacio
   */
  async publishEspacioTelemetry(
    lugarId: string,
    espacioId: string,
    telemetry: TelemetryAggregations
  ): Promise<void> {
    try {
      const telemetryPayload = {
        espacioId,
        lugarId,
        timestamp: telemetry.timestampAgregacion,
        latest: {
          temperature: telemetry.latestTempC,
          humidity: telemetry.latestHumidityPct,
          co2: telemetry.latestCo2Ppm,
          occupancy: telemetry.latestOccupancy,
          power: telemetry.latestPowerW,
        },
        aggregated: {
          avgTemperature5min: telemetry.avgTemp5Min,
          avgCo25min: telemetry.avgCo25Min,
          maxOccupancy5min: telemetry.maxOccupancy5Min,
        },
      };

      await this.messageBroker.publish(
        `frontend/${lugarId}/telemetry/${espacioId}/live`,
        telemetryPayload,
        { qos: 0, retain: true } // Retained para que frontend reciba último estado
      );

      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.debug(`📊 Telemetría publicada para espacio ${espacioId}`);
      }
    } catch (error) {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.error(`Error publicando telemetría: ${error.message}`);
      }
    }
  }

  /**
   * 📈 Publica resumen consolidado del lugar
   */
  async publishLugarTelemetrySummary(
    lugarId: string,
    espaciosSummary: Array<{
      espacioId: string;
      espacioNombre: string;
      telemetry: TelemetryAggregations;
      alertasActivas: number;
      estado: 'online' | 'offline' | 'warning';
    }>
  ): Promise<void> {
    try {
      const summaryPayload = {
        lugarId,
        timestamp: new Date().toISOString(),
        totalEspacios: espaciosSummary.length,
        espaciosOnline: espaciosSummary.filter(e => e.estado === 'online').length,
        totalAlertasActivas: espaciosSummary.reduce((sum, e) => sum + e.alertasActivas, 0),
        promedios: {
          ocupacion: this.calculateAverage(espaciosSummary, 'telemetry.latestOccupancy'),
          co2: this.calculateAverage(espaciosSummary, 'telemetry.latestCo2Ppm'),
          temperatura: this.calculateAverage(espaciosSummary, 'telemetry.latestTempC'),
        },
        espacios: espaciosSummary.map(e => ({
          espacioId: e.espacioId,
          nombre: e.espacioNombre,
          estado: e.estado,
          alertasActivas: e.alertasActivas,
          ultimaActualizacion: e.telemetry?.timestampAgregacion,
        })),
      };

      await this.messageBroker.publish(
        `frontend/${lugarId}/telemetry/summary`,
        summaryPayload,
        { qos: 0, retain: true }
      );

      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.debug(`📈 Resumen lugar publicado: ${lugarId}`);
      }
    } catch (error) {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.error(`Error publicando resumen lugar: ${error.message}`);
      }
    }
  }

  // --- DASHBOARD ---

  /**
   * 🎯 Publica resumen completo del dashboard para un lugar
   */
  async publishDashboardSummary(
    lugarId: string,
    dashboardData: DashboardData
  ): Promise<void> {
    try {
      const dashboardPayload = {
        lugarId,
        lugar: dashboardData.lugar,
        timestamp: new Date().toISOString(),
        resumen: {
          totalEspacios: dashboardData.espacios.length,
          espaciosActivos: dashboardData.espacios.filter(e => e.telemetria).length,
          alertasActivas: dashboardData.alertasRecientes.filter(a => !a.resolvedAt).length,
          alertasUltimas24h: dashboardData.alertasRecientes.length,
        },
        alertasRecientes: dashboardData.alertasRecientes.slice(0, 10).map(a => ({
          id: a.id,
          espacioId: a.espacioId,
          kind: a.kind,
          startedAt: a.startedAt,
          resolvedAt: a.resolvedAt,
          severity: this.getAlertSeverity(a.kind || a.tipo),
        })),
        espaciosEstado: dashboardData.espacios.map(e => ({
          espacioId: e.id,
          nombre: e.nombre,
          capacidad: e.capacidad,
          ocupacionActual: e.telemetria?.latestOccupancy || 0,
          co2Actual: e.telemetria?.latestCo2Ppm || 0,
          estado: this.getEspacioStatus(e),
          ultimaActualizacion: e.telemetria?.timestampAgregacion,
        })),
      };

      await this.messageBroker.publish(
        `frontend/${lugarId}/dashboard/summary`,
        dashboardPayload,
        { qos: 0, retain: true }
      );

      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.log(`🎯 Dashboard publicado para lugar ${lugarId}`);
      }
    } catch (error) {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      if (!isTestEnv) {
        this.logger.error(`Error publicando dashboard: ${error.message}`);
      }
    }
  }

  // --- HELPERS PRIVADOS ---

  private buildAlertPayload(alert: Alerta, isResolved = false) {
    return {
      alertId: alert.id,
      espacioId: alert.espacioId,
      lugarId: alert.lugarId,
      kind: alert.kind,
      severity: this.getAlertSeverity(alert.kind),
      startedAt: alert.startedAt,
      resolvedAt: alert.resolvedAt,
      isResolved,
      metadata: alert.metaJson,
      timestamp: isResolved ? alert.resolvedAt : alert.startedAt,
    };
  }

  private getAlertSeverity(kind: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (kind) {
      case 'CO2':
        return 'high';
      case 'OCCUPANCY_MAX':
        return 'critical';
      case 'OCCUPANCY_UNEXPECTED':
        return 'medium';
      default:
        return 'low';
    }
  }

  private getEspacioStatus(espacio: EspacioDashboardInfo): 'online' | 'offline' | 'warning' {
    if (!espacio.telemetria?.timestampAgregacion) return 'offline';
    
    const now = new Date();
    const lastUpdate = new Date(espacio.telemetria.timestampAgregacion);
    const diffMinutes = (now.getTime() - lastUpdate.getTime()) / (1000 * 60);
    
    if (diffMinutes > 10) return 'offline';
    if (diffMinutes > 5) return 'warning';
    return 'online';
  }

  private calculateAverage(data: Record<string, unknown>[], path: string): number {
    const values = data
      .map(item => this.getNestedValue(item, path))
      .filter((val): val is number => val !== null && val !== undefined && typeof val === 'number' && !isNaN(val));
    
    if (values.length === 0) return 0;
    return Math.round(values.reduce((sum, val) => sum + val, 0) / values.length);
  }

  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
}
import { 
  Controller, 
  Get, 
  Param, 
  Query,
  Logger,
  ParseUUIDPipe,
  HttpStatus,
  HttpException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Public } from '../../../shared/infrastructure/auth/decorators/public.decorator';
import { TelemetryAggregations } from '../../domain/entities/telemetry-aggregation.entity';
import { Alerta } from '../../domain/entities/alerta.entity';
import { GetLugarByIdUseCase } from '../../../booking/application/use-cases/get-lugar-by-id.use-case';
import { GetEspaciosUseCase } from '../../../booking/application/use-cases/get-espacios.use-case';
import { GetEspacioByIdUseCase } from '../../../booking/application/use-cases/get-espacio-by-id.use-case';
import { MqttNotificationService } from '../../infrastructure/messaging/mqtt-notification.service';
import { AlertasService } from '../../alertas/alertas.service';

/**
 * 📊 Controlador REST para Dashboards del Sistema IoT
 * Proporciona APIs para vistas consolidadas de lugares, espacios y sistema completo
 */
@Controller('iot/dashboard')
@Public()
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(
    @InjectRepository(TelemetryAggregations)
    private readonly telemetryRepository: Repository<TelemetryAggregations>,
    @InjectRepository(Alerta)
    private readonly alertaRepository: Repository<Alerta>,
    private readonly getLugarByIdUseCase: GetLugarByIdUseCase,
    private readonly getEspaciosUseCase: GetEspaciosUseCase,
    private readonly getEspacioByIdUseCase: GetEspacioByIdUseCase,
    private readonly mqttNotificationService: MqttNotificationService,
    private readonly alertasService: AlertasService,
  ) {}

  /**
   * 🏢 GET /iot/dashboard/lugar/:lugarId
   * Dashboard completo de un lugar específico
   */
  @Get('lugar/:lugarId')
  async getDashboardLugar(@Param('lugarId', ParseUUIDPipe) lugarId: string) {
    try {
      // 1. Obtener información del lugar
      const lugar = await this.getLugarByIdUseCase.execute(lugarId);
      
      // 2. Obtener espacios del lugar
      const espaciosResult = await this.getEspaciosUseCase.execute({});
      const espacios = espaciosResult.data.filter(e => e.lugarId === lugarId);

      // 3. Obtener telemetría de todos los espacios
      const telemetryData = await this.telemetryRepository.find({
        where: { lugarId },
        relations: ['espacio'],
        order: { timestampAgregacion: 'DESC' },
      });

      // 4. Obtener alertas recientes (últimas 24h)
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const alertasRecientes = await this.alertaRepository.find({
        where: { lugarId },
        relations: ['espacio'],
        order: { startedAt: 'DESC' },
        take: 50,
      });

      // 5. Procesamiento de datos
      const espaciosConTelemetria = espacios.map(espacio => {
        const telemetria = telemetryData.find(t => t.espacioId === espacio.id);
        const alertasActivas = alertasRecientes.filter(
          a => a.espacioId === espacio.id && !a.resolvedAt
        );
        
        // Estado del dispositivo
        let deviceStatus: 'online' | 'offline' | 'warning' = 'offline';
        if (telemetria) {
          const diffMinutes = (Date.now() - telemetria.timestampAgregacion.getTime()) / (1000 * 60);
          if (diffMinutes <= 5) deviceStatus = 'online';
          else if (diffMinutes <= 10) deviceStatus = 'warning';
        }

        return {
          ...espacio,
          telemetria,
          alertasActivas: alertasActivas.length,
          deviceStatus,
          utilizacion: telemetria ? 
            Math.round((telemetria.latestOccupancy / espacio.capacidad) * 100) : 0,
        };
      });

      // 6. Calcular métricas agregadas
      const metricas = this.calculateLugarMetrics(espaciosConTelemetria, alertasRecientes);

      // 7. Publicar resumen consolidado vía MQTT
      await this.publishDashboardSummary(lugarId, {
        lugar,
        espacios: espaciosConTelemetria,
        alertasRecientes,
        metricas,
      });

      return {
        lugar: {
          id: lugar.id,
          nombre: lugar.nombre,
          ciudad: lugar.ciudad,
          pais: lugar.pais,
          tipoEdificacion: lugar.tipoEdificacion,
        },
        resumen: metricas,
        espacios: espaciosConTelemetria.map(e => ({
          id: e.id,
          nombre: e.nombre,
          capacidad: e.capacidad,
          deviceStatus: e.deviceStatus,
          utilizacion: e.utilizacion,
          alertasActivas: e.alertasActivas,
          telemetriaActual: e.telemetria ? {
            temperatura: e.telemetria.latestTempC,
            humedad: e.telemetria.latestHumidityPct,
            co2: e.telemetria.latestCo2Ppm,
            ocupacion: e.telemetria.latestOccupancy,
            ultimaActualizacion: e.telemetria.timestampAgregacion,
          } : null,
        })),
        alertasRecientes: alertasRecientes.slice(0, 10).map(a => ({
          id: a.id,
          espacioId: a.espacioId,
          espacioNombre: a.espacio?.nombre,
          tipo: a.kind,
          severidad: this.getAlertSeverity(a.kind),
          iniciada: a.startedAt,
          resuelta: a.resolvedAt,
          duracion: a.resolvedAt ? this.calculateDuration(a.startedAt, a.resolvedAt) : null,
          activa: !a.resolvedAt,
        })),
        generadoEn: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo dashboard lugar ${lugarId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener dashboard del lugar',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 🏠 GET /iot/dashboard/espacio/:espacioId
   * Dashboard detallado de un espacio específico
   */
  @Get('espacio/:espacioId')
  async getDashboardEspacio(@Param('espacioId', ParseUUIDPipe) espacioId: string) {
    try {
      // 1. Obtener información del espacio
      const espacio = await this.getEspacioByIdUseCase.execute(espacioId);
      
      // 2. Obtener telemetría actual
      const telemetriaActual = await this.telemetryRepository.findOne({
        where: { espacioId },
        order: { timestampAgregacion: 'DESC' },
      });

      // 3. Obtener histórico (últimas 24h)
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const historicoTelemetria = await this.telemetryRepository.find({
        where: { espacioId },
        order: { timestampAgregacion: 'DESC' },
        take: 144, // cada 10 min x 24h = 144 registros máximo
      });

      // 4. Obtener alertas del espacio
      const alertasEspacio = await this.alertaRepository.find({
        where: { espacioId },
        order: { startedAt: 'DESC' },
        take: 20,
      });

      // 5. Obtener buffer en tiempo real
      const bufferTiempoReal = this.alertasService.getTelemetryBuffer(espacioId);

      // 6. Estado del dispositivo
      let deviceStatus: 'online' | 'offline' | 'warning' = 'offline';
      let lastSeen: Date | null = null;
      
      if (telemetriaActual) {
        lastSeen = telemetriaActual.timestampAgregacion;
        const diffMinutes = (Date.now() - lastSeen.getTime()) / (1000 * 60);
        if (diffMinutes <= 5) deviceStatus = 'online';
        else if (diffMinutes <= 10) deviceStatus = 'warning';
      }

      return {
        espacio: {
          id: espacio.id,
          nombre: espacio.nombre,
          capacidad: espacio.capacidad,
          descripcion: espacio.descripcion,
          lugar: espacio.lugar,
        },
        device: {
          status: deviceStatus,
          lastSeen,
          isConnected: deviceStatus === 'online',
        },
        telemetriaActual: telemetriaActual ? {
          timestamp: telemetriaActual.timestampAgregacion,
          sensores: {
            temperatura: telemetriaActual.latestTempC,
            humedad: telemetriaActual.latestHumidityPct,
            co2: telemetriaActual.latestCo2Ppm,
            ocupacion: telemetriaActual.latestOccupancy,
            potencia: telemetriaActual.latestPowerW,
          },
          agregaciones: {
            temperaturaPromedio5min: telemetriaActual.avgTemp5Min,
            co2Promedio5min: telemetriaActual.avgCo25Min,
            ocupacionMaxima5min: telemetriaActual.maxOccupancy5Min,
          },
        } : null,
        utilizacion: {
          actual: telemetriaActual ? 
            Math.round((telemetriaActual.latestOccupancy / espacio.capacidad) * 100) : 0,
          capacidad: espacio.capacidad,
          disponible: espacio.capacidad - (telemetriaActual?.latestOccupancy || 0),
        },
        alertas: {
          activas: alertasEspacio.filter(a => !a.resolvedAt).length,
          ultimas24h: alertasEspacio.filter(a => a.startedAt >= last24h).length,
          historial: alertasEspacio.map(a => ({
            id: a.id,
            tipo: a.kind,
            severidad: this.getAlertSeverity(a.kind),
            iniciada: a.startedAt,
            resuelta: a.resolvedAt,
            activa: !a.resolvedAt,
            metadata: a.metaJson,
          })),
        },
        tendencias: {
          historico24h: historicoTelemetria.map(h => ({
            timestamp: h.timestampAgregacion,
            co2: h.latestCo2Ppm,
            temperatura: h.latestTempC,
            ocupacion: h.latestOccupancy,
          })),
          bufferTiempoReal: bufferTiempoReal.slice(-20).map(b => ({ // últimos 20 puntos
            timestamp: b.timestamp,
            co2: b.co2_ppm,
            temperatura: b.temp_c,
            ocupacion: b.occupancy,
          })),
        },
        generadoEn: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo dashboard espacio ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener dashboard del espacio',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 📊 GET /iot/dashboard/overview
   * Vista general del sistema (todos los lugares)
   */
  @Get('overview')
  async getDashboardOverview() {
    try {
      // Obtener todas las telemetrías
      const todasTelemetrias = await this.telemetryRepository.find({
        relations: ['espacio', 'lugar'],
        order: { timestampAgregacion: 'DESC' },
      });

      // Obtener todas las alertas activas
      const alertasActivas = await this.alertaRepository.find({
        where: { resolvedAt: IsNull() },
        relations: ['espacio'],
      });

      // Agrupar por lugar
      const lugaresSummary = todasTelemetrias.reduce((acc, t) => {
        const lugarId = t.lugarId;
        
        if (!acc[lugarId]) {
          acc[lugarId] = {
            lugarId,
            lugarNombre: t.lugar?.nombre,
            espacios: new Set(),
            dispositivos: {
              online: 0,
              warning: 0,
              offline: 0,
            },
            alertasActivas: 0,
            promedios: {
              co2: [],
              temperatura: [],
              ocupacion: [],
            },
          };
        }

        acc[lugarId].espacios.add(t.espacioId);
        
        // Estado del dispositivo
        const diffMinutes = (Date.now() - t.timestampAgregacion.getTime()) / (1000 * 60);
        if (diffMinutes <= 5) acc[lugarId].dispositivos.online++;
        else if (diffMinutes <= 10) acc[lugarId].dispositivos.warning++;
        else acc[lugarId].dispositivos.offline++;

        // Agregar para promedios
        if (t.latestCo2Ppm) acc[lugarId].promedios.co2.push(t.latestCo2Ppm);
        if (t.latestTempC) acc[lugarId].promedios.temperatura.push(t.latestTempC);
        if (t.latestOccupancy) acc[lugarId].promedios.ocupacion.push(t.latestOccupancy);

        return acc;
      }, {});

      // Contar alertas por lugar
      alertasActivas.forEach(alerta => {
        if (lugaresSummary[alerta.lugarId]) {
          lugaresSummary[alerta.lugarId].alertasActivas++;
        }
      });

      // Calcular métricas finales
      const resumenLugares = Object.values(lugaresSummary).map((lugar: any) => ({
        lugarId: lugar.lugarId,
        lugarNombre: lugar.lugarNombre,
        totalEspacios: lugar.espacios.size,
        dispositivos: lugar.dispositivos,
        alertasActivas: lugar.alertasActivas,
        promedios: {
          co2: lugar.promedios.co2.length > 0 ? 
            Math.round(lugar.promedios.co2.reduce((a, b) => a + b, 0) / lugar.promedios.co2.length) : 0,
          temperatura: lugar.promedios.temperatura.length > 0 ? 
            Math.round(lugar.promedios.temperatura.reduce((a, b) => a + b, 0) / lugar.promedios.temperatura.length * 10) / 10 : 0,
          ocupacion: lugar.promedios.ocupacion.length > 0 ? 
            Math.round(lugar.promedios.ocupacion.reduce((a, b) => a + b, 0) / lugar.promedios.ocupacion.length) : 0,
        },
      }));

      return {
        resumenGeneral: {
          totalLugares: resumenLugares.length,
          totalEspacios: resumenLugares.reduce((sum, l) => sum + l.totalEspacios, 0),
          totalDispositivos: {
            online: resumenLugares.reduce((sum, l) => sum + l.dispositivos.online, 0),
            warning: resumenLugares.reduce((sum, l) => sum + l.dispositivos.warning, 0),
            offline: resumenLugares.reduce((sum, l) => sum + l.dispositivos.offline, 0),
          },
          totalAlertasActivas: alertasActivas.length,
        },
        lugares: resumenLugares,
        alertasPorTipo: this.groupAlertsByType(alertasActivas),
        generadoEn: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Error obteniendo dashboard overview: ${error.message}`);
      throw new HttpException(
        'Error al obtener overview del dashboard',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  // --- HELPERS PRIVADOS ---

  private calculateLugarMetrics(espacios: any[], alertas: any[]) {
    const espaciosOnline = espacios.filter(e => e.deviceStatus === 'online').length;
    const alertasActivas = alertas.filter(a => !a.resolvedAt).length;
    
    const telemetriasValidas = espacios.filter(e => e.telemetria);
    
    return {
      totalEspacios: espacios.length,
      espaciosOnline,
      espaciosOffline: espacios.length - espaciosOnline,
      alertasActivas,
      alertasUltimas24h: alertas.length,
      ocupacionTotal: telemetriasValidas.reduce((sum, e) => sum + (e.telemetria?.latestOccupancy || 0), 0),
      capacidadTotal: espacios.reduce((sum, e) => sum + e.capacidad, 0),
      utilizacionPromedio: espacios.length > 0 ? 
        Math.round(espacios.reduce((sum, e) => sum + e.utilizacion, 0) / espacios.length) : 0,
      promedios: {
        co2: this.calculateAverage(telemetriasValidas, 'telemetria.latestCo2Ppm'),
        temperatura: this.calculateAverage(telemetriasValidas, 'telemetria.latestTempC'),
        humedad: this.calculateAverage(telemetriasValidas, 'telemetria.latestHumidityPct'),
      },
    };
  }

  private async publishDashboardSummary(lugarId: string, dashboardData: any) {
    try {
      await this.mqttNotificationService.publishDashboardSummary(lugarId, dashboardData);
    } catch (error) {
      this.logger.warn(`Error publicando dashboard summary: ${error.message}`);
      // No fallar la respuesta por error de MQTT
    }
  }

  private groupAlertsByType(alertas: any[]) {
    return alertas.reduce((acc, alerta) => {
      acc[alerta.kind] = (acc[alerta.kind] || 0) + 1;
      return acc;
    }, {});
  }

  private getAlertSeverity(kind: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (kind) {
      case 'CO2': return 'high';
      case 'OCCUPANCY_MAX': return 'critical';
      case 'OCCUPANCY_UNEXPECTED': return 'medium';
      default: return 'low';
    }
  }

  private calculateDuration(startedAt: Date, resolvedAt: Date): string {
    const diffMs = resolvedAt.getTime() - startedAt.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    if (diffMinutes < 60) return `${diffMinutes}m`;
    
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    
    if (hours < 24) return `${hours}h ${minutes}m`;
    
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  }

  private calculateAverage(items: any[], path: string): number {
    const values = items
      .map(item => this.getNestedValue(item, path))
      .filter(val => val !== null && val !== undefined && !isNaN(val));
    
    if (values.length === 0) return 0;
    return Math.round(values.reduce((sum, val) => sum + val, 0) / values.length * 10) / 10;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
}
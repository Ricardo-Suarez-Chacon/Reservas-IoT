import { 
  Controller, 
  Get, 
  Param, 
  Query,
  Logger,
  ParseUUIDPipe,
  HttpStatus,
  HttpException,
  BadRequestException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TelemetryAggregations } from '../../domain/entities/telemetry-aggregation.entity';
import { AlertasService } from '../../alertas/alertas.service';
import { Public } from '../../../shared/infrastructure/auth/decorators/public.decorator';
import type { 
  RawTelemetryData, 
  BufferAggregations, 
  LugarStatsResumen 
} from '../../../shared/types/telemetry-stats.type';

/**
 * 📊 Controlador REST para consulta de Telemetría
 * Proporciona APIs para consultar datos de sensores y buffer histórico
 */
@Controller('iot/telemetry')
@Public()
export class TelemetryController {
  private readonly logger = new Logger(TelemetryController.name);

  constructor(
    @InjectRepository(TelemetryAggregations)
    private readonly telemetryRepository: Repository<TelemetryAggregations>,
    private readonly alertasService: AlertasService, // Para acceder al buffer
  ) {}

  /**
   * 📈 GET /iot/telemetry/:espacioId/current
   * Obtener estado actual de telemetría de un espacio
   */
  @Get(':espacioId/current')
  async getCurrentTelemetry(@Param('espacioId', ParseUUIDPipe) espacioId: string) {
    try {
      const telemetry = await this.telemetryRepository.findOne({
        where: { espacioId },
        relations: ['espacio', 'lugar'],
        order: { timestampAgregacion: 'DESC' },
      });

      if (!telemetry) {
        throw new HttpException(
          'No hay datos de telemetría para este espacio',
          HttpStatus.NOT_FOUND
        );
      }

      // Calcular estado del dispositivo
      const lastUpdate = new Date(telemetry.timestampAgregacion);
      const now = new Date();
      const diffMinutes = (now.getTime() - lastUpdate.getTime()) / (1000 * 60);
      
      let deviceStatus: 'online' | 'offline' | 'warning';
      if (diffMinutes > 10) deviceStatus = 'offline';
      else if (diffMinutes > 5) deviceStatus = 'warning';
      else deviceStatus = 'online';

      return {
        espacioId: telemetry.espacioId,
        lugarId: telemetry.lugarId,
        espacio: {
          nombre: telemetry.espacio?.nombre,
          capacidad: telemetry.espacio?.capacidad,
        },
        lugar: {
          nombre: telemetry.lugar?.nombre,
        },
        deviceStatus,
        lastUpdate: telemetry.timestampAgregacion,
        timeSinceLastUpdate: this.formatTimeDifference(diffMinutes),
        current: {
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
        alerts: {
          highCo2DurationSec: telemetry.highCo2DurationSec,
          highOccupancyDurationSec: telemetry.highOccupancyDurationSec,
          unexpectedOccupancyDurationSec: telemetry.unexpectedOccupancyDurationSec,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo telemetría actual ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener telemetría actual',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 📊 GET /iot/telemetry/:espacioId/buffer
   * Obtener buffer de datos para gráficas (últimos N minutos)
   */
  @Get(':espacioId/buffer')
  async getTelemetryBuffer(
    @Param('espacioId', ParseUUIDPipe) espacioId: string,
    @Query('minutes') minutes: number = 5,
  ) {
    try {
      // Validaciones
      if (minutes < 1 || minutes > 60) {
        throw new BadRequestException('Los minutos deben estar entre 1 y 60');
      }

      // Acceder al buffer del AlertasService
      const bufferData = this.alertasService.getTelemetryBuffer(espacioId);
      
      if (!bufferData || bufferData.length === 0) {
        return {
          espacioId,
          timeWindow: minutes,
          dataPoints: 0,
          data: [],
          aggregations: null,
          message: 'No hay datos en el buffer para este espacio',
        };
      }

      // Filtrar por ventana de tiempo
      const cutoffTime = new Date(Date.now() - minutes * 60 * 1000);
      const filteredData = bufferData.filter(d => d.timestamp >= cutoffTime);

      // Formatear datos para gráficas
      const formattedData = filteredData.map(d => ({
        timestamp: d.timestamp.toISOString(),
        co2_ppm: d.co2_ppm,
        temperature: d.temp_c,
        humidity: d.humidity_pct,
        occupancy: d.occupancy,
        power: d.power_w,
      }));

      // Calcular agregaciones
      const aggregations = this.calculateBufferAggregations(filteredData);

      return {
        espacioId,
        timeWindow: minutes,
        dataPoints: filteredData.length,
        data: formattedData,
        aggregations,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo buffer ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener buffer de telemetría',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 📊 GET /iot/telemetry/summary
   * Obtener resumen de telemetría por lugar
   */
  @Get('summary/by-lugar')
  async getTelemetrySummary(@Query('lugar_id') lugarId?: string) {
    try {
      let queryBuilder = this.telemetryRepository.createQueryBuilder('t')
        .leftJoinAndSelect('t.espacio', 'espacio')
        .leftJoinAndSelect('t.lugar', 'lugar');

      if (lugarId) {
        queryBuilder = queryBuilder.where('t.lugarId = :lugarId', { lugarId });
      }

      const telemetryData = await queryBuilder
        .orderBy('t.timestampAgregacion', 'DESC')
        .getMany();

      // Agrupar por lugar
      const summary = telemetryData.reduce((acc, t) => {
        const lugarKey = t.lugarId;
        
        if (!acc[lugarKey]) {
          acc[lugarKey] = {
            lugarId: t.lugarId,
            lugarNombre: t.lugar?.nombre,
            espacios: [],
            totals: {
              avgCo2: 0,
              avgTemperature: 0,
              totalOccupancy: 0,
              espaciosOnline: 0,
              espaciosTotal: 0,
            },
          };
        }

        // Estado del dispositivo
        const lastUpdate = new Date(t.timestampAgregacion);
        const diffMinutes = (Date.now() - lastUpdate.getTime()) / (1000 * 60);
        let status: 'online' | 'offline' | 'warning';
        if (diffMinutes > 10) status = 'offline';
        else if (diffMinutes > 5) status = 'warning';
        else status = 'online';

        acc[lugarKey].espacios.push({
          espacioId: t.espacioId,
          espacioNombre: t.espacio?.nombre,
          status,
          lastUpdate: t.timestampAgregacion,
          current: {
            co2: t.latestCo2Ppm,
            temperature: t.latestTempC,
            occupancy: t.latestOccupancy,
            humidity: t.latestHumidityPct,
          },
        });

        return acc;
      }, {});

      // Calcular totales por lugar
      Object.values(summary).forEach((lugar: any) => {
        const espacios = lugar.espacios;
        lugar.totals = {
          espaciosTotal: espacios.length,
          espaciosOnline: espacios.filter(e => e.status === 'online').length,
          avgCo2: this.calculateAverage(espacios, 'current.co2'),
          avgTemperature: this.calculateAverage(espacios, 'current.temperature'),
          totalOccupancy: espacios.reduce((sum, e) => sum + (e.current.occupancy || 0), 0),
        };
      });

      return {
        summary: Object.values(summary),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      // Silenciar errores de validación en testing (UUID inválidos son tests de seguridad)
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      const isValidationError = error.message.includes('invalid input syntax for type uuid');
      
      if (!isTestEnv || !isValidationError) {
        this.logger.error(`Error obteniendo resumen de telemetría: ${error.message}`);
      }
      throw new HttpException(
        'Error al obtener resumen de telemetría',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 🕐 GET /iot/telemetry/:espacioId/history
   * Obtener histórico de agregaciones guardadas
   */
  @Get(':espacioId/history')
  async getTelemetryHistory(
    @Param('espacioId', ParseUUIDPipe) espacioId: string,
    @Query('hours') hours: number = 24,
    @Query('limit') limit: number = 100,
  ) {
    try {
      // Validaciones
      if (hours < 1 || hours > 168) { // máximo 1 semana
        throw new BadRequestException('Las horas deben estar entre 1 y 168 (1 semana)');
      }
      if (limit < 1) {
        throw new BadRequestException('El límite debe ser mayor a 0');
      }
      if (limit > 500) limit = 500;

      const startTime = new Date(Date.now() - hours * 60 * 60 * 1000);

      const history = await this.telemetryRepository.find({
        where: {
          espacioId,
        },
        order: { timestampAgregacion: 'DESC' },
        take: limit,
      });

      // Filtrar por tiempo y formatear
      const filteredHistory = history
        .filter(h => h.timestampAgregacion >= startTime)
        .map(h => ({
          timestamp: h.timestampAgregacion,
          latest: {
            temperature: h.latestTempC,
            humidity: h.latestHumidityPct,
            co2: h.latestCo2Ppm,
            occupancy: h.latestOccupancy,
            power: h.latestPowerW,
          },
          aggregated: {
            avgTemperature5min: h.avgTemp5Min,
            avgCo25min: h.avgCo25Min,
            maxOccupancy5min: h.maxOccupancy5Min,
          },
        }));

      return {
        espacioId,
        timeWindow: `${hours} hours`,
        recordsFound: filteredHistory.length,
        data: filteredHistory,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo histórico ${espacioId}: ${error.message}`);
      throw new HttpException(
        'Error al obtener histórico de telemetría',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  // --- HELPERS PRIVADOS ---

  private calculateBufferAggregations(data: RawTelemetryData[]): BufferAggregations | null {
    if (data.length === 0) return null;

    return {
      avgCo2: Math.round(data.reduce((sum, d) => sum + d.co2_ppm, 0) / data.length),
      avgTemperature: Math.round(data.reduce((sum, d) => sum + d.temp_c, 0) / data.length * 10) / 10,
      avgHumidity: Math.round(data.reduce((sum, d) => sum + d.humidity_pct, 0) / data.length * 10) / 10,
      maxOccupancy: Math.max(...data.map(d => d.occupancy)),
      minOccupancy: Math.min(...data.map(d => d.occupancy)),
      avgPower: data[0].power_w ? Math.round(data.reduce((sum, d) => sum + (d.power_w || 0), 0) / data.length) : undefined,
      totalReadings: data.length,
      periodStart: data[data.length - 1].timestamp,
      periodEnd: data[0].timestamp,
    };
  }

  private calculateAverage(items: Record<string, unknown>[], path: string): number {
    const values = items
      .map(item => this.getNestedValue(item, path))
      .filter((val): val is number => val !== null && val !== undefined && typeof val === 'number' && !isNaN(val));
    
    if (values.length === 0) return 0;
    return Math.round(values.reduce((sum, val) => sum + val, 0) / values.length * 10) / 10;
  }

  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private formatTimeDifference(minutes: number): string {
    if (minutes < 1) return 'Menos de 1 minuto';
    if (minutes < 60) return `${Math.floor(minutes)} minutos`;
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.floor(minutes % 60);
    
    if (hours < 24) {
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }
    
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  }
}
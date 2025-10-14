import { 
  Controller, 
  Get, 
  Put,
  Param, 
  Query,
  Body,
  Logger,
  ParseUUIDPipe,
  HttpStatus,
  HttpException,
  BadRequestException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alerta, AlertaKind } from '../../domain/entities/alerta.entity';
import { MqttNotificationService } from '../../infrastructure/messaging/mqtt-notification.service';
import { Public } from '../../../shared/infrastructure/auth/decorators/public.decorator';

/**
 * 🚨 Controlador REST para gestión de Alertas
 * Proporciona APIs para consultar y gestionar alertas del sistema IoT
 */
@Controller('iot/alerts')
@Public()
export class AlertasController {
  private readonly logger = new Logger(AlertasController.name);

  constructor(
    @InjectRepository(Alerta)
    private readonly alertaRepository: Repository<Alerta>,
    private readonly mqttNotificationService: MqttNotificationService,
  ) {}

  /**
   * 📊 GET /iot/alerts
   * Obtener alertas con filtros y paginación
   */
  @Get()
  async getAlertas(
    @Query('lugar_id') lugarId?: string,
    @Query('espacio_id') espacioId?: string,
    @Query('kind') kind?: AlertaKind,
    @Query('status') status: 'active' | 'resolved' | 'all' = 'all',
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    try {
      // Validaciones
      if (limit > 100) limit = 100;
      if (offset < 0) offset = 0;

      const queryBuilder = this.alertaRepository.createQueryBuilder('alerta')
        .leftJoinAndSelect('alerta.espacio', 'espacio')
        .leftJoinAndSelect('espacio.lugar', 'lugar');

      // Filtros
      if (lugarId) {
        queryBuilder.andWhere('alerta.lugarId = :lugarId', { lugarId });
      }

      if (espacioId) {
        queryBuilder.andWhere('alerta.espacioId = :espacioId', { espacioId });
      }

      if (kind) {
        queryBuilder.andWhere('alerta.kind = :kind', { kind });
      }

      // Filtro por estado
      switch (status) {
        case 'active':
          queryBuilder.andWhere('alerta.resolvedAt IS NULL');
          break;
        case 'resolved':
          queryBuilder.andWhere('alerta.resolvedAt IS NOT NULL');
          break;
        // 'all' no agrega filtro
      }

      // Filtros de fecha
      if (startDate) {
        queryBuilder.andWhere('alerta.startedAt >= :startDate', { 
          startDate: new Date(startDate) 
        });
      }

      if (endDate) {
        queryBuilder.andWhere('alerta.startedAt <= :endDate', { 
          endDate: new Date(endDate) 
        });
      }

      // Ordenamiento y paginación
      queryBuilder
        .orderBy('alerta.startedAt', 'DESC')
        .skip(offset)
        .take(limit);

      const [alertas, total] = await queryBuilder.getManyAndCount();

      return {
        data: alertas.map(alerta => ({
          id: alerta.id,
          espacioId: alerta.espacioId,
          lugarId: alerta.lugarId,
          espacioNombre: alerta.espacio?.nombre,
          lugarNombre: alerta.espacio?.lugar?.nombre,
          kind: alerta.kind,
          severity: this.getAlertSeverity(alerta.kind),
          startedAt: alerta.startedAt,
          resolvedAt: alerta.resolvedAt,
          duration: alerta.resolvedAt ? 
            this.calculateDuration(alerta.startedAt, alerta.resolvedAt) : null,
          isActive: !alerta.resolvedAt,
          metadata: alerta.metaJson,
        })),
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
        filters: {
          lugarId,
          espacioId,
          kind,
          status,
          startDate,
          endDate,
        },
      };
    } catch (error) {
      this.logger.error(`Error obteniendo alertas: ${error.message}`);
      throw new HttpException(
        'Error al obtener alertas',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 🎯 GET /iot/alerts/:id
   * Obtener detalles de una alerta específica
   */
  @Get(':id')
  async getAlertaById(@Param('id', ParseUUIDPipe) id: string) {
    try {
      const alerta = await this.alertaRepository.findOne({
        where: { id },
        relations: ['espacio', 'espacio.lugar'],
      });

      if (!alerta) {
        throw new HttpException('Alerta no encontrada', HttpStatus.NOT_FOUND);
      }

      return {
        id: alerta.id,
        espacioId: alerta.espacioId,
        lugarId: alerta.lugarId,
        espacio: {
          id: alerta.espacio.id,
          nombre: alerta.espacio.nombre,
          capacidad: alerta.espacio.capacidad,
          lugar: {
            id: alerta.espacio.lugar.id,
            nombre: alerta.espacio.lugar.nombre,
          },
        },
        kind: alerta.kind,
        severity: this.getAlertSeverity(alerta.kind),
        startedAt: alerta.startedAt,
        resolvedAt: alerta.resolvedAt,
        duration: alerta.resolvedAt ? 
          this.calculateDuration(alerta.startedAt, alerta.resolvedAt) : null,
        isActive: !alerta.resolvedAt,
        metadata: alerta.metaJson,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error obteniendo alerta ${id}: ${error.message}`);
      throw new HttpException(
        'Error al obtener alerta',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * ✅ PUT /iot/alerts/:id/resolve
   * Resolver manualmente una alerta activa
   */
  @Put(':id/resolve')
  async resolveAlerta(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() resolveDto: { reason?: string; resolvedBy?: string }
  ) {
    try {
      const alerta = await this.alertaRepository.findOne({
        where: { id },
      });

      if (!alerta) {
        throw new HttpException('Alerta no encontrada', HttpStatus.NOT_FOUND);
      }

      if (alerta.resolvedAt) {
        throw new BadRequestException('La alerta ya está resuelta');
      }

      // Resolver alerta
      alerta.resolvedAt = new Date();
      alerta.metaJson = {
        ...alerta.metaJson,
        manualResolution: {
          reason: resolveDto.reason || 'Resuelta manualmente',
          resolvedBy: resolveDto.resolvedBy || 'Admin',
          resolvedAt: new Date().toISOString(),
        },
      };

      const resolvedAlerta = await this.alertaRepository.save(alerta);

      // Publicar resolución vía MQTT
      await this.mqttNotificationService.publishResolvedAlert(resolvedAlerta);

      this.logger.log(`✅ Alerta ${id} resuelta manualmente`);

      return {
        success: true,
        message: 'Alerta resuelta exitosamente',
        alerta: {
          id: resolvedAlerta.id,
          kind: resolvedAlerta.kind,
          resolvedAt: resolvedAlerta.resolvedAt,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      
      this.logger.error(`Error resolviendo alerta ${id}: ${error.message}`);
      throw new HttpException(
        'Error al resolver alerta',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * 📈 GET /iot/alerts/summary
   * Obtener resumen de alertas por lugar
   */
  @Get('summary/by-lugar')
  async getAlertasSummary(@Query('lugar_id') lugarId?: string) {
    try {
      let queryBuilder = this.alertaRepository.createQueryBuilder('alerta')
        .leftJoin('alerta.espacio', 'espacio')
        .leftJoin('espacio.lugar', 'lugar');

      if (lugarId) {
        queryBuilder = queryBuilder.where('alerta.lugarId = :lugarId', { lugarId });
      }

      // Alertas activas por lugar
      const activeAlertsQuery = queryBuilder.clone()
        .select(['alerta.lugarId', 'lugar.nombre as lugarNombre'])
        .addSelect('COUNT(*)', 'totalActive')
        .andWhere('alerta.resolvedAt IS NULL')
        .groupBy('alerta.lugarId, lugar.nombre');

      // Alertas por tipo en las últimas 24h
      const last24hQuery = queryBuilder.clone()
        .select(['alerta.lugarId', 'alerta.kind'])
        .addSelect('COUNT(*)', 'count')
        .andWhere('alerta.startedAt >= :last24h', { 
          last24h: new Date(Date.now() - 24 * 60 * 60 * 1000) 
        })
        .groupBy('alerta.lugarId, alerta.kind');

      const [activeAlerts, last24hAlerts] = await Promise.all([
        activeAlertsQuery.getRawMany(),
        last24hQuery.getRawMany(),
      ]);

      return {
        summary: {
          totalActiveAlerts: activeAlerts.reduce((sum, item) => sum + parseInt(item.totalActive), 0),
          alertsByLugar: activeAlerts,
          last24hByType: last24hAlerts.reduce((acc, item) => {
            if (!acc[item.alerta_lugar_id]) {
              acc[item.alerta_lugar_id] = {};
            }
            acc[item.alerta_lugar_id][item.alerta_kind] = parseInt(item.count);
            return acc;
          }, {}),
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Error obteniendo resumen de alertas: ${error.message}`);
      throw new HttpException(
        'Error al obtener resumen de alertas',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  // --- HELPERS PRIVADOS ---

  private getAlertSeverity(kind: AlertaKind): 'low' | 'medium' | 'high' | 'critical' {
    switch (kind) {
      case AlertaKind.CO2:
        return 'high';
      case AlertaKind.OCCUPANCY_MAX:
        return 'critical';
      case AlertaKind.OCCUPANCY_UNEXPECTED:
        return 'medium';
      default:
        return 'low';
    }
  }

  private calculateDuration(startedAt: Date, resolvedAt: Date): string {
    const diffMs = resolvedAt.getTime() - startedAt.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays}d ${diffHours % 24}h ${diffMinutes % 60}m`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes % 60}m`;
    } else {
      return `${diffMinutes}m`;
    }
  }
}
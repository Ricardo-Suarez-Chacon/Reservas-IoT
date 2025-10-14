import { Injectable, NotFoundException, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceDesired } from '../domain/entities/device-desired.entity';
import { DeviceReported } from '../domain/entities/device-reported.entity';
import { TelemetryAggregations } from '../domain/entities/telemetry-aggregation.entity';
import type { IMessageBroker } from '../../shared/interfaces/message-broker.interface';
import type { IReportedMessageHandler } from '../../shared/interfaces/iot-message-handler.interface';
import { MESSAGE_BROKER_TOKEN } from '../../shared/interfaces/message-broker.interface';
import { GetEspacioByIdUseCase } from '../../booking/application/use-cases/get-espacio-by-id.use-case';
import type { 
  UpdateDeviceConfigDto, 
  DigitalTwinResponseDto,
  DigitalTwinSummaryDto 
} from '../interfaces/dtos/iot.dto';

const DESIRED_TOPIC_BASE = 'sites/{siteId}/offices/{officeId}/desired';

@Injectable()
export class GemeloDigitalService implements IReportedMessageHandler {
  private readonly logger = new Logger(GemeloDigitalService.name);

  constructor(
    @InjectRepository(DeviceDesired)
    private readonly desiredRepository: Repository<DeviceDesired>,
    @InjectRepository(DeviceReported)
    private readonly reportedRepository: Repository<DeviceReported>,
    @InjectRepository(TelemetryAggregations)
    private readonly telemetryRepository: Repository<TelemetryAggregations>,
    @Inject(MESSAGE_BROKER_TOKEN)
    private readonly messageBroker: IMessageBroker, // Inyección usando interface
    private readonly getEspacioByIdUseCase: GetEspacioByIdUseCase,
  ) {
    // ❌ ELIMINAMOS el listener del constructor - ahora se maneja por inyección
  }

  // --- Lógica del Estado REPORTADO (Recibido del Dispositivo) ---

  /**
   * Procesa un mensaje REPORTED y actualiza el estado real del dispositivo en la DB.
   * Este método es llamado asíncronamente por el MqttMessageBroker hexagonal.
   */
  public async handleReportedMessage(topic: string, payload: string) {
    try {
      // 1. Extraer IDs del tópico (ej. sites/{siteId}/offices/{officeId}/reported)
      const topicParts = topic.split('/');
      
      // Validar formato del tópico
      if (topicParts.length !== 5 || topicParts[0] !== 'sites' || topicParts[2] !== 'offices' || topicParts[4] !== 'reported') {
        throw new Error(`Formato de tópico inválido: ${topic}. Esperado: sites/{siteId}/offices/{officeId}/reported`);
      }
      
      const siteId = topicParts[1];
      const officeId = topicParts[3];
      const espacioId = officeId; // Renombramos 'officeId' a nuestro 'espacioId'

      const data = JSON.parse(payload);

      const reportedData: Partial<DeviceReported> = {
        espacioId: espacioId,
        samplingIntervalSec: data.samplingIntervalSec,
        firmwareVersion: data.firmwareVersion,
        ts: new Date(data.ts || Date.now()),
      };

      // 2. Persistir/Actualizar: Usamos save para hacer INSERT o UPDATE
      await this.reportedRepository.upsert(reportedData, ['espacioId']);

      this.logger.debug(`[RX REPORTED] Estado de ${espacioId} actualizado.`);

      // 3. 💡 Lógica de Sincronización: Aquí podríamos llamar a un método de chequeo
      // para ver si este reporte finalmente resolvió una divergencia con el estado deseado.
    } catch (error) {
      this.logger.error(`Error procesando mensaje REPORTED: ${error.message}`);
    }
  }

  // --- Lógica del Estado DESEADO (Enviado desde el Frontend) ---

  /**
   * 🆕 Inicializar gemelo digital con configuración estándar
   */
  async initializeDigitalTwin(
    espacioId: string,
    siteId: string,
    config: UpdateDeviceConfigDto
  ): Promise<DeviceDesired> {
    // 1. Validar que el espacio existe
    await this.getEspacioByIdUseCase.execute(espacioId);

    // 2. Verificar si ya existe una configuración deseada
    const existingDesired = await this.desiredRepository.findOneBy({ espacioId });
    
    if (existingDesired) {
      // Si ya existe, actualizar la configuración
      const updatedDesired = Object.assign(existingDesired, config);
      await this.desiredRepository.save(updatedDesired);
      
      this.logger.log(`Gemelo digital actualizado para espacio ${espacioId}`);
      return updatedDesired;
    }

    // 3. Crear nueva configuración deseada
    const newDesired = await this.desiredRepository.create({
      espacioId,
      samplingIntervalSec: config.samplingIntervalSec || 60,
      co2AlertThreshold: config.co2AlertThreshold || 1000
    });

    await this.desiredRepository.save(newDesired);

    // 4. Publicar configuración inicial en MQTT
    const topic = DESIRED_TOPIC_BASE
      .replace('{siteId}', siteId)
      .replace('{officeId}', espacioId);

    const mqttPayload = {
      samplingIntervalSec: newDesired.samplingIntervalSec,
      co2_alert_threshold: newDesired.co2AlertThreshold,
    };

    this.messageBroker.publish(topic, mqttPayload);

    this.logger.log(
      `[INITIALIZE] Gemelo digital creado para ${espacioId} en tópico ${topic}`
    );

    return newDesired;
  }

  /**
   * Recibe un comando de actualización del Controller (desde el Frontend).
   */
  async updateDesiredState(
    espacioId: string,
    siteId: string,
    updateDto: UpdateDeviceConfigDto,
  ): Promise<DeviceDesired> {
    // 1. Validar que el espacio exista
    await this.getEspacioByIdUseCase.execute(espacioId);

    // 2. Persistir/Actualizar lo Deseado en la base de datos
    const desiredState = await this.desiredRepository.findOneBy({ espacioId });
    if (!desiredState) {
      // Si no existe, creamos el registro inicial (asumimos que ya lo hay, pero prevemos)
      throw new NotFoundException(
        'Configuración deseada no encontrada para este espacio.',
      );
    }

    const updatedDesired = Object.assign(desiredState, updateDto);
    await this.desiredRepository.save(updatedDesired);

    // 3. Publicar el cambio en MQTT (RETAINED: true)
    const topic = DESIRED_TOPIC_BASE.replace('{siteId}', siteId).replace(
      '{officeId}',
      espacioId,
    );

    // Solo enviamos los campos relevantes para el dispositivo
    const mqttPayload = {
      samplingIntervalSec: updatedDesired.samplingIntervalSec,
      co2_alert_threshold: updatedDesired.co2AlertThreshold,
    };

    this.messageBroker.publish(topic, mqttPayload); // Usa retención por defecto

    this.logger.log(
      `[TX DESIRED] Comando enviado a ${espacioId} en tópico ${topic}.`,
    );

    return updatedDesired;
  }



  // --- Lógica de Consulta y Divergencia ---

  /**
   * Recupera el estado completo del Gemelo Digital (Deseado, Reportado y Divergencia).
   * Útil para el dashboard del Frontend.
   */
  async getDigitalTwin(espacioId: string) {
    const desired = await this.desiredRepository.findOneBy({ espacioId });
    const reported = await this.reportedRepository.findOneBy({ espacioId });

    if (!desired) {
      throw new NotFoundException('Gemelo Digital Deseado no encontrado.');
    }

    // 🎯 Detectar la Divergencia (esencial para el Frontend)
    let isDivergent = false;
    if (reported) {
      if (
        reported.samplingIntervalSec !== desired.samplingIntervalSec ||
        // Aquí se pueden añadir más campos para la comparación
        reported.firmwareVersion !== 'expected_version' // Ejemplo de chequeo de versión
      ) {
        isDivergent = true;
      }
    } else {
      // Si no hay reporte, siempre hay divergencia (dispositivo desconectado o no reportado)
      isDivergent = true;
    }

    return {
      espacioId,
      desired,
      reported,
      isDivergent,
      lastUpdated: reported?.ts,
    };
  }

  // --- Métodos Extendidos para la API ---

  /**
   * 📊 Obtener resumen de todos los gemelos digitales
   */
  async getAllDigitalTwinsSummary(lugarId?: string): Promise<DigitalTwinSummaryDto[]> {
    // Construir consulta base
    const queryBuilder = this.desiredRepository.createQueryBuilder('desired')
      .leftJoinAndSelect('desired.espacio', 'espacio')
      .leftJoin('device_reported', 'reported', 'reported.espacio_id = desired.espacio_id')
      .select([
        'desired.espacioId as "espacioId"',
        'espacio.nombre as "espacioNombre"',
        'desired.co2AlertThreshold as "co2AlertThreshold"',
        'desired.samplingIntervalSec as "samplingIntervalSec"',
        'reported.ts as "lastReported"',
        'reported.firmwareVersion as "firmwareVersion"'
      ]);

    if (lugarId) {
      queryBuilder.where('espacio.lugarId = :lugarId', { lugarId });
    }

    const results = await queryBuilder.getRawMany();

    return results.map(row => {
      const lastReported = row.lastReported ? new Date(row.lastReported) : undefined;
      const isOnline = lastReported && (Date.now() - lastReported.getTime()) < 5 * 60 * 1000; // 5 min
      
      let status: 'healthy' | 'warning' | 'error' | 'offline' = 'offline';
      if (isOnline) {
        status = 'healthy';
      } else if (lastReported && (Date.now() - lastReported.getTime()) < 30 * 60 * 1000) {
        status = 'warning'; // Reportó en últimos 30 min pero no en últimos 5 min
      }

      return {
        espacioId: row.espacioId,
        espacioNombre: row.espacioNombre || 'Sin nombre',
        status,
        isDivergent: !isOnline, // Simplificado por ahora
        lastReported,
        co2AlertThreshold: row.co2AlertThreshold,
        samplingIntervalSec: row.samplingIntervalSec
      };
    });
  }

  /**
   * 🎯 Obtener estado completo del gemelo digital con métricas
   */
  async getDigitalTwinComplete(espacioId: string): Promise<DigitalTwinResponseDto> {
    const desired = await this.desiredRepository.findOne({
      where: { espacioId },
      relations: ['espacio']
    });

    if (!desired) {
      throw new NotFoundException('Gemelo Digital no encontrado.');
    }

    const reported = await this.reportedRepository.findOneBy({ espacioId });
    
    // Obtener métricas de telemetría reciente
    const recentTelemetry = await this.telemetryRepository.findOne({
      where: { espacioId },
      order: { timestampAgregacion: 'DESC' }
    });

    // Calcular estado de salud
    const lastReported = reported?.ts;
    const isOnline = lastReported && (Date.now() - lastReported.getTime()) < 5 * 60 * 1000;
    
    let health: 'healthy' | 'warning' | 'error' | 'offline' = 'offline';
    if (isOnline) {
      health = 'healthy';
    } else if (lastReported && (Date.now() - lastReported.getTime()) < 30 * 60 * 1000) {
      health = 'warning';
    } else if (lastReported) {
      health = 'error';
    }

    // Detectar divergencia
    const isDivergent = !reported || !isOnline;

    return {
      espacioId,
      espacio: desired.espacio ? {
        nombre: desired.espacio.nombre,
        capacidad: desired.espacio.capacidad
      } : undefined,
      desired: {
        samplingIntervalSec: desired.samplingIntervalSec,
        co2AlertThreshold: desired.co2AlertThreshold
      },
      reported: reported ? {
        samplingIntervalSec: reported.samplingIntervalSec,
        firmwareVersion: reported.firmwareVersion,
        lastReported: reported.ts
      } : null,
      status: {
        isOnline: !!isOnline,
        isDivergent,
        lastSync: reported?.ts,
        health
      },
      metrics: {
        lastTelemetry: recentTelemetry?.timestampAgregacion,
        uptimePercent: this.calculateUptimePercent(reported?.ts)
      }
    };
  }

  /**
   * 🔄 Forzar sincronización del dispositivo
   */
  async forceSyncDevice(espacioId: string): Promise<void> {
    const desired = await this.desiredRepository.findOne({
      where: { espacioId },
      relations: ['espacio']
    });

    if (!desired) {
      throw new NotFoundException('Configuración deseada no encontrada.');
    }

    // Obtener lugar_id del espacio
    const espacio = await this.getEspacioByIdUseCase.execute(espacioId);
    
    // Enviar comando de sincronización
    const topic = DESIRED_TOPIC_BASE
      .replace('{siteId}', espacio.lugarId)
      .replace('{officeId}', espacioId);

    const syncPayload = {
      command: 'FORCE_SYNC',
      timestamp: new Date().toISOString(),
      samplingIntervalSec: desired.samplingIntervalSec,
      co2_alert_threshold: desired.co2AlertThreshold,
    };

    this.messageBroker.publish(topic, syncPayload);
    
    this.logger.log(`Comando FORCE_SYNC enviado a ${espacioId}`);
  }

  /**
   * 📋 Obtener estado de salud del dispositivo
   */
  async getDeviceHealth(espacioId: string): Promise<{
    espacioId: string;
    health: string;
    isOnline: boolean;
    isDivergent: boolean;
    lastReported?: Date;
    uptime?: string;
  }> {
    const reported = await this.reportedRepository.findOneBy({ espacioId });
    
    if (!reported) {
      return {
        espacioId,
        health: 'offline',
        isOnline: false,
        isDivergent: true
      };
    }

    const isOnline = (Date.now() - reported.ts.getTime()) < 5 * 60 * 1000;
    
    let health = 'offline';
    if (isOnline) {
      health = 'healthy';
    } else if ((Date.now() - reported.ts.getTime()) < 30 * 60 * 1000) {
      health = 'warning';
    } else {
      health = 'error';
    }

    return {
      espacioId,
      health,
      isOnline,
      isDivergent: !isOnline,
      lastReported: reported.ts,
      uptime: this.formatUptime(reported.ts)
    };
  }

  // --- Métodos auxiliares ---

  private calculateUptimePercent(lastReported?: Date): number | undefined {
    if (!lastReported) return undefined;
    
    const now = Date.now();
    const last24h = now - (24 * 60 * 60 * 1000);
    const reportedTime = lastReported.getTime();
    
    if (reportedTime < last24h) return 0;
    
    // Simplificado: si reportó en las últimas 24h, asumimos uptime proporcional
    const timeSinceReport = now - reportedTime;
    const maxOfflineTime = 10 * 60 * 1000; // 10 minutos max offline acceptable
    
    return Math.max(0, Math.min(100, (1 - timeSinceReport / maxOfflineTime) * 100));
  }

  private formatUptime(lastReported: Date): string {
    const diff = Date.now() - lastReported.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
  }
}

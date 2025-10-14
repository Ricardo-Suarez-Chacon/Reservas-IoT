import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Alerta, AlertaKind } from '../domain/entities/alerta.entity';
import { TelemetryAggregations } from '../domain/entities/telemetry-aggregation.entity';
import type { IMessageBroker } from '../../shared/interfaces/message-broker.interface';
import type { ITelemetryMessageHandler } from '../../shared/interfaces/iot-message-handler.interface';
import { MESSAGE_BROKER_TOKEN } from '../../shared/interfaces/message-broker.interface';
import { GemeloDigitalService } from '../gemelo-digital/gemelo-digital.service';
import { GetEspacioByIdUseCase } from '../../booking/application/use-cases/get-espacio-by-id.use-case';
import { GetReservasUseCase } from '../../booking/application/use-cases/get-reservas.use-case';
import { TelemetryData, SimpleAlertMetadata } from '../interfaces/dtos/iot.dto';
import { MqttNotificationService } from '../infrastructure/messaging/mqtt-notification.service';
import type { 
  AlertaConfig, 
  EspacioInfo, 
  AlertaMetadata 
} from '../../shared/types/alerta-processing.type';

@Injectable()
export class AlertasService implements ITelemetryMessageHandler {
  private readonly logger = new Logger(AlertasService.name);

  // 🎯 Estructura para almacenar el estado temporal del contador de alertas (Stateful Service)
  private alertCounters: Map<string, { timer: number; lastCheck: number }> =
    new Map();

  // 📊 NUEVO: Buffer para agregaciones reales de telemetría
  // Map<espacioId, Array<datos_últimos_5min>>
  private telemetryBuffer: Map<string, Array<{
    timestamp: Date;
    temp_c: number;
    humidity_pct: number;
    co2_ppm: number;
    occupancy: number;
    power_w: number;
  }>> = new Map();

  // ⏰ Configuración de ventanas de tiempo (en milisegundos)
  private readonly BUFFER_WINDOW_MS = 5 * 60 * 1000; // 5 minutos
  private readonly CLEANUP_INTERVAL_MS = 30 * 1000;  // Limpiar cada 30 segundos

  constructor(
    @InjectRepository(Alerta)
    private readonly alertaRepository: Repository<Alerta>,
    @InjectRepository(TelemetryAggregations)
    private readonly telemetryRepository: Repository<TelemetryAggregations>,

    // Inyección usando interface en lugar de implementación concreta
    @Inject(MESSAGE_BROKER_TOKEN)
    private readonly messageBroker: IMessageBroker,
    private readonly gemeloDigitalService: GemeloDigitalService,
    private readonly getEspacioByIdUseCase: GetEspacioByIdUseCase,
    private readonly getReservasUseCase: GetReservasUseCase,
    private readonly mqttNotificationService: MqttNotificationService,
  ) {
    // 🧹 Configurar limpieza periódica del buffer
    this.setupBufferCleanup();
  }

  /**
   * 🎯 Manejador principal: Procesa el dato empírico y dispara las reglas.
   */
  public async handleTelemetryMessage(topic: string, payload: string) {
    try {
      this.logger.debug(`🔍 DEBUG: Procesando tópico: ${topic}`);
      const topicParts = topic.split('/');
      this.logger.debug(`🔍 DEBUG: Partes del tópico:`, topicParts);
      
      // Tópico esperado: sites/{siteId}/offices/{officeId}/telemetry
      // Índices:           0     1        2       3         4
      if (topicParts.length !== 5 || topicParts[0] !== 'sites' || topicParts[2] !== 'offices' || topicParts[4] !== 'telemetry') {
        throw new Error(`Formato de tópico inválido: ${topic}. Esperado: sites/{siteId}/offices/{officeId}/telemetry`);
      }
      
      const siteId = topicParts[1];   // ✅ lugar_id desde el tópico
      const officeId = topicParts[3]; // ✅ espacio_id desde el tópico
      
      this.logger.debug(`🔍 DEBUG: siteId=${siteId}, officeId=${officeId}`);
      
      const espacioId = officeId;
      const lugarId = siteId;
      this.logger.debug(`🔍 DEBUG: espacioId=${espacioId}, lugarId=${lugarId}`);
      
      const data = JSON.parse(payload);

      // 1. **Procesar/Guardar Agregaciones** (Aquí iría la lógica de buffer de 5-10 min)
      await this.processAndAggregateData(espacioId, lugarId, data);

      // 2. **Aplicar Reglas de Alerta**
      await this.checkAllRules(espacioId, lugarId, data);
    } catch (error) {
      this.logger.error(`Error procesando mensaje TELEMETRY: ${error.message}`);
      this.logger.error(`Stack trace:`, error.stack);
    }
  }

  // --- Lógica de persistencia de agregaciones (Modelo de Historial) ---
  private async processAndAggregateData(
    espacioId: string,
    lugarId: string,
    data: TelemetryData,
  ) {
    this.logger.debug(`🔍 DEBUG: processAndAggregateData con espacioId=${espacioId}, lugarId=${lugarId}`);
    
    // 📊 PASO 1: Agregar datos al buffer
    this.addToBuffer(espacioId, data);
    
    // 🧮 PASO 2: Calcular agregaciones REALES desde el buffer
    const aggregations = this.calculateAggregations(espacioId);
    
    // 💾 PASO 3: Preparar datos para BD
    const latestData: Partial<TelemetryAggregations> = {
      espacioId,
      lugarId,
      timestampAgregacion: new Date(data.ts || Date.now()),
      
      // Últimos valores (instantáneos)
      latestTempC: data.temp_c,
      latestHumidityPct: data.humidity_pct,
      latestCo2Ppm: data.co2_ppm,
      latestOccupancy: data.occupancy,
      latestPowerW: data.power_w,
      
      // ✅ AGREGACIONES REALES calculadas desde buffer
      avgTemp5Min: aggregations.avgTemp,
      avgCo25Min: aggregations.avgCo2,
      maxOccupancy5Min: aggregations.maxOccupancy,
    };

    this.logger.debug(`🔍 DEBUG: Agregaciones calculadas:`, {
      bufferSize: this.telemetryBuffer.get(espacioId)?.length || 0,
      avgTemp: aggregations.avgTemp,
      avgCo2: aggregations.avgCo2,
      maxOccupancy: aggregations.maxOccupancy
    });

    // Upsert: Guardar agregaciones actualizadas
    const upsertResult = await this.telemetryRepository.upsert(latestData, ['espacioId']);
    
    // 📡 Publicar telemetría en tiempo real vía MQTT
    const savedTelemetry = await this.telemetryRepository.findOne({
      where: { espacioId },
    });
    
    if (savedTelemetry) {
      await this.mqttNotificationService.publishEspacioTelemetry(
        lugarId, 
        espacioId, 
        savedTelemetry
      );
    }
    
    this.logger.debug(`🔍 DEBUG: Datos insertados exitosamente`);
  }

  /**
   * 📊 Agregar nuevo dato al buffer circular de 5 minutos
   */
  private addToBuffer(espacioId: string, data: TelemetryData) {
    // Inicializar buffer si no existe
    if (!this.telemetryBuffer.has(espacioId)) {
      this.telemetryBuffer.set(espacioId, []);
    }

    const buffer = this.telemetryBuffer.get(espacioId)!;
    
    // Agregar nuevo dato
    buffer.push({
      timestamp: new Date(data.ts),
      temp_c: data.temp_c,
      humidity_pct: data.humidity_pct,
      co2_ppm: data.co2_ppm,
      occupancy: data.occupancy,
      power_w: data.power_w,
    });

    // Limpiar datos antiguos (> 5 minutos)
    this.cleanOldData(espacioId);
  }

  /**
   * 🧮 Calcular agregaciones desde el buffer
   */
  private calculateAggregations(espacioId: string) {
    const buffer = this.telemetryBuffer.get(espacioId) || [];
    
    if (buffer.length === 0) {
      return {
        avgTemp: 0,
        avgCo2: 0,
        maxOccupancy: 0,
      };
    }

    // Cálculos matemáticos reales
    const avgTemp = buffer.reduce((sum, d) => sum + d.temp_c, 0) / buffer.length;
    const avgCo2 = buffer.reduce((sum, d) => sum + d.co2_ppm, 0) / buffer.length;
    const maxOccupancy = Math.max(...buffer.map(d => d.occupancy));

    return {
      avgTemp: Math.round(avgTemp * 100) / 100,  // 2 decimales
      avgCo2: Math.round(avgCo2),                // Entero
      maxOccupancy,                              // Entero
    };
  }

  /**
   * 🧹 Limpiar datos antiguos del buffer (> 5 minutos)
   */
  private cleanOldData(espacioId: string) {
    const buffer = this.telemetryBuffer.get(espacioId);
    if (!buffer) return;

    const cutoffTime = new Date(Date.now() - this.BUFFER_WINDOW_MS);
    
    // Filtrar solo datos recientes
    const recentData = buffer.filter(d => d.timestamp >= cutoffTime);
    
    // Actualizar buffer
    this.telemetryBuffer.set(espacioId, recentData);
    
    this.logger.debug(`🧹 Buffer limpiado para ${espacioId}: ${buffer.length} -> ${recentData.length} registros`);
  }

  /**
   * ⏰ Configurar limpieza periódica de todos los buffers
   */
  private setupBufferCleanup() {
    setInterval(() => {
      this.logger.debug('🧹 Limpieza periódica de buffers iniciada');
      
      for (const espacioId of this.telemetryBuffer.keys()) {
        this.cleanOldData(espacioId);
      }
      
      // Eliminar espacios sin datos
      for (const [espacioId, buffer] of this.telemetryBuffer.entries()) {
        if (buffer.length === 0) {
          this.telemetryBuffer.delete(espacioId);
          this.logger.debug(`�️ Buffer eliminado para espacio inactivo: ${espacioId}`);
        }
      }
      
    }, this.CLEANUP_INTERVAL_MS);
  }

  // --- Lógica de Chequeo de Reglas (Implementación Completa según Documentación) ---

  private async checkAllRules(
    espacioId: string,
    lugarId: string,
    data: TelemetryData,
  ) {
    try {
      // 1. Obtener configuración del gemelo digital (puede fallar si no existe)
      let config: AlertaConfig | null = null;
      let espacio: EspacioInfo | null = null;
      
      try {
        config = await this.gemeloDigitalService.getDigitalTwin(espacioId);
        espacio = await this.getEspacioByIdUseCase.execute(espacioId);
      } catch (error) {
        this.logger.warn(`⚠️ No se pudo obtener configuración para ${espacioId}: ${error.message}`);
        // Continuar con valores por defecto para demostración
        config = { desired: { co2AlertThreshold: 1000 }, espacioId };
        espacio = { capacidad: 10, id: espacioId, nombre: 'Espacio desconocido' };
      }

      // 2. Obtener agregaciones del buffer para evaluación
      const aggregations = this.calculateAggregations(espacioId);
      const currentTelemetry = await this.getCurrentTelemetryState(espacioId);

      // 🚨 REGLA 1: CO₂ Alto
      await this.checkCO2Alert(
        espacioId,
        lugarId,
        aggregations.avgCo2,
        config?.desired.co2AlertThreshold || 1000
      );

      // 👥 REGLA 2: Ocupación Máxima Excedida  
      await this.checkOccupancyMaxAlert(
        espacioId,
        lugarId,
        aggregations.maxOccupancy,
        espacio?.capacidad || 10
      );

      // ⚠️ REGLA 3: Ocupación Inesperada
      await this.checkUnexpectedOccupancyAlert(
        espacioId,
        lugarId,
        data.occupancy
      );

    } catch (error) {
      this.logger.error(`Error evaluando reglas para ${espacioId}: ${error.message}`);
    }
  }

  /**
   * 🚨 REGLA 1: CO₂ Alto
   * Abrir: co2_ppm > threshold por 5min consecutivos
   * Resolver: co2_ppm <= threshold por 2min consecutivos
   */
  private async checkCO2Alert(espacioId: string, lugarId: string, avgCo2: number, threshold: number) {
    const alertType = AlertaKind.CO2;
    const isViolation = avgCo2 > threshold;
    
    const OPEN_DURATION_MS = 5 * 60 * 1000;  // 5 minutos
    const RESOLVE_DURATION_MS = 2 * 60 * 1000; // 2 minutos
    
    await this.evaluateAlertRule({
      espacioId,
      lugarId,
      alertType,
      isViolation,
      openDurationMs: OPEN_DURATION_MS,
      resolveDurationMs: RESOLVE_DURATION_MS,
      metadata: {
        value: avgCo2,
        currentValue: avgCo2,
        threshold,
        deviation: avgCo2 - threshold,
        unit: 'ppm',
        timestamp: new Date().toISOString(),
        alertType: alertType.toString()
      }
    });
  }

  /**
   * 👥 REGLA 2: Ocupación Máxima Excedida
   * Abrir: occupancy > capacity por 2min consecutivos
   * Resolver: occupancy <= capacity por 1min consecutivo
   */
  private async checkOccupancyMaxAlert(espacioId: string, lugarId: string, maxOccupancy: number, capacity: number) {
    const alertType = AlertaKind.OCCUPANCY_MAX;
    const isViolation = maxOccupancy > capacity;
    
    const OPEN_DURATION_MS = 2 * 60 * 1000;  // 2 minutos
    const RESOLVE_DURATION_MS = 1 * 60 * 1000; // 1 minuto
    
    await this.evaluateAlertRule({
      espacioId,
      lugarId,
      alertType,
      isViolation,
      openDurationMs: OPEN_DURATION_MS,
      resolveDurationMs: RESOLVE_DURATION_MS,
      metadata: {
        value: maxOccupancy,
        currentValue: maxOccupancy,
        threshold: capacity,
        deviation: maxOccupancy - capacity,
        unit: 'personas',
        timestamp: new Date().toISOString(),
        alertType: alertType.toString()
      }
    });
  }

  /**
   * ⚠️ REGLA 3: Ocupación Inesperada (Simplificada)
   * Abrir: occupancy > 0 por 10min fuera de horario laboral
   * Resolver: occupancy == 0 por 5min o regreso al horario válido
   * 
   * NOTA: Para la prueba, asumimos horario 9AM-6PM. 
   * En producción, esto vendría de la configuración del espacio.
   */
  private async checkUnexpectedOccupancyAlert(espacioId: string, lugarId: string, occupancy: number) {
    const alertType = AlertaKind.OCCUPANCY_UNEXPECTED;
    
    // Simulación de horario laboral (9AM - 6PM)
    const now = new Date();
    const hour = now.getHours();
    const isBusinessHours = hour >= 9 && hour < 18;
    
    // Simplificado: Solo detectar ocupación fuera de horario
    const isViolation = !isBusinessHours && occupancy > 0;
    
    const OPEN_DURATION_MS = 10 * 60 * 1000; // 10 minutos
    const RESOLVE_DURATION_MS = 5 * 60 * 1000; // 5 minutos
    
    await this.evaluateAlertRule({
      espacioId,
      lugarId,
      alertType,
      isViolation,
      openDurationMs: OPEN_DURATION_MS,
      resolveDurationMs: RESOLVE_DURATION_MS,
      metadata: {
        value: occupancy,
        currentValue: occupancy,
        threshold: 0,
        currentHour: hour,
        isBusinessHours,
        unit: 'personas',
        timestamp: new Date().toISOString(),
        alertType: alertType.toString()
      }
    });
  }

  /**
   * 🎯 Motor genérico de evaluación de reglas de alerta con ventanas de tiempo
   */
  private async evaluateAlertRule({
    espacioId,
    lugarId,
    alertType,
    isViolation,
    openDurationMs,
    resolveDurationMs,
    metadata
  }: {
    espacioId: string;
    lugarId: string;
    alertType: AlertaKind;
    isViolation: boolean;
    openDurationMs: number;
    resolveDurationMs: number;
    metadata: AlertaMetadata;
  }) {
    const key = `${espacioId}-${alertType}`;
    const now = Date.now();

    // 1. Obtener la alerta activa actual (si existe)
    const activeAlert = await this.alertaRepository.findOne({
      where: { espacioId, kind: alertType, resolvedAt: IsNull() },
      order: { startedAt: 'DESC' },
    });

    // Inicializar o actualizar contadores de estado
    if (!this.alertCounters.has(key)) {
      this.alertCounters.set(key, { timer: 0, lastCheck: now });
    }
    const counter = this.alertCounters.get(key)!;

    const timeElapsed = now - counter.lastCheck;
    counter.lastCheck = now;

    if (isViolation) {
      // Condición de violación cumplida
      counter.timer += timeElapsed;
      if (activeAlert) {
        // Ya está abierto, mantener
        counter.timer = openDurationMs;
      } else if (counter.timer >= openDurationMs) {
        // ABRIR ALERTA
        const newAlert = this.alertaRepository.create({
          espacioId,
          lugarId,
          kind: alertType,
          startedAt: new Date(),
          metaJson: metadata,
        });
        await this.alertaRepository.save(newAlert);
        this.logger.warn(`🚨 ALERTA ABIERTA: ${alertType} en ${espacioId}`, metadata);
      }
    } else if (activeAlert) {
      // Condición de resolución
      counter.timer -= timeElapsed;
      if (counter.timer <= 0) {
        // RESOLVER ALERTA
        activeAlert.resolvedAt = new Date();
        activeAlert.metaJson = {
          ...activeAlert.metaJson,
          resolvedMetadata: metadata,
        };
        await this.alertaRepository.save(activeAlert);
        this.logger.log(`✅ ALERTA RESUELTA: ${alertType} en ${espacioId}`, metadata);
        counter.timer = 0;
      }
    } else {
      // No hay violación y no hay alerta activa
      counter.timer = Math.max(0, counter.timer - timeElapsed);
    }

    // Actualizar contador
    this.alertCounters.set(key, counter);
  }

  /**
   * Obtener estado actual de telemetría (helper para reglas complejas)
   */
  private async getCurrentTelemetryState(espacioId: string) {
    return await this.telemetryRepository.findOne({
      where: { espacioId },
      order: { timestampAgregacion: 'DESC' }
    });
  }

  /**
   * 🎯 Implementación Genérica del Motor de Alerta (Manejo de Contadores y Persistencia)
   * * Esta es la función central que maneja la persistencia de las alertas basadas en
   * el tiempo (las ventanas de 5 min, 2 min, etc.)
   */
  private async checkAlert(
    espacioId: string,
    lugarId: string,
    kind: AlertaKind,
    conditionMet: boolean,
    openDurationMs: number,
    resolveDurationMs: number,
    meta: SimpleAlertMetadata,
  ) {
    const key = `${espacioId}-${kind}`;
    const now = Date.now();

    // 1. Obtener la alerta activa actual (si existe)
    const activeAlert = await this.alertaRepository.findOne({
      where: { espacioId, kind, resolvedAt: IsNull() },
      order: { startedAt: 'DESC' },
    });

    // Inicializar o actualizar contadores de estado (simplificación del tiempo)
    if (!this.alertCounters.has(key)) {
      this.alertCounters.set(key, { timer: 0, lastCheck: now });
    }
    const counter = this.alertCounters.get(key)!; // Non-null assertion - sabemos que existe

    const timeElapsed = now - counter.lastCheck;
    counter.lastCheck = now;

    if (conditionMet) {
      // Condición de apertura cumplida
      counter.timer += timeElapsed;
      if (activeAlert) {
        // Ya está abierto, no hacer nada más.
        counter.timer = openDurationMs; // Mantenerlo al máximo
      } else if (counter.timer >= openDurationMs) {
        // ABRIR ALERTA
        const newAlert = this.alertaRepository.create({
          espacioId,
          lugarId,
          kind,
          startedAt: new Date(),
          metaJson: meta,
        });
        const savedAlert = await this.alertaRepository.save(newAlert);
        this.logger.warn(`🚨 ALERTA ABIERTA: ${kind} en ${espacioId}`);
        
        // � Publicar nueva alerta vía MQTT
        await this.mqttNotificationService.publishNewAlert(savedAlert);
      }
    } else if (activeAlert) {
      // Condición de cierre/resolución
      counter.timer -= timeElapsed;
      if (counter.timer <= 0) {
        // RESOLVER ALERTA
        activeAlert.resolvedAt = new Date();
        activeAlert.metaJson = {
          ...activeAlert.metaJson,
          resolvedMetadata: meta,
        };
        const resolvedAlert = await this.alertaRepository.save(activeAlert);
        this.logger.log(`✅ ALERTA RESUELTA: ${kind} en ${espacioId}`);
        counter.timer = 0; // Reset
        
        // � Publicar alerta resuelta vía MQTT
        await this.mqttNotificationService.publishResolvedAlert(resolvedAlert);
      }
    } else {
      // No hay condición y no hay alerta activa, resetear contadores
      counter.timer = 0;
    }

    // Persistir el cambio en el contador (OJO: en una aplicación real, esto iría a una caché distribuida)
    this.alertCounters.set(key, counter);
  }

  // --- MÉTODOS PÚBLICOS PARA CONSULTA ---

  /**
   * 📊 Obtener buffer de telemetría para APIs de consulta
   * Método público para que otros servicios accedan al buffer de datos
   */
  public getTelemetryBuffer(espacioId: string): Array<{
    timestamp: Date;
    temp_c: number;
    humidity_pct: number;
    co2_ppm: number;
    occupancy: number;
    power_w: number;
  }> {
    return this.telemetryBuffer.get(espacioId) || [];
  }

  /**
   * 📈 Obtener estadísticas del buffer
   */
  public getBufferStats(): {
    totalEspacios: number;
    espaciosConDatos: Array<{
      espacioId: string;
      dataPoints: number;
      lastUpdate: Date | null;
    }>;
  } {
    const espaciosConDatos = Array.from(this.telemetryBuffer.entries()).map(([espacioId, buffer]) => ({
      espacioId,
      dataPoints: buffer.length,
      lastUpdate: buffer.length > 0 ? buffer[buffer.length - 1].timestamp : null,
    }));

    return {
      totalEspacios: this.telemetryBuffer.size,
      espaciosConDatos: espaciosConDatos.filter(e => e.dataPoints > 0),
    };
  }
}

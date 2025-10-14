import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mqtt from 'mqtt';
import { MqttClient } from 'mqtt';
import {
  IMessageBroker,
  MessageHandler,
} from '../../interfaces/message-broker.interface';
import type {
  IReportedMessageHandler,
  ITelemetryMessageHandler,
} from '../../interfaces/iot-message-handler.interface';

// 🎯 Tópicos de Suscripción (Wildcards)
const TELEMETRY_TOPIC = 'sites/+/offices/+/telemetry';
const REPORTED_TOPIC = 'sites/+/offices/+/reported';

@Injectable()
export class MqttMessageBroker
  implements IMessageBroker, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MqttMessageBroker.name);
  private client: MqttClient;
  private isConnected = false;
  
  // Handlers registrables dinámicamente
  private reportedHandlers: IReportedMessageHandler[] = [];
  private telemetryHandlers: ITelemetryMessageHandler[] = [];

  constructor(
    private configService: ConfigService,
  ) {}

  // Métodos para registrar handlers dinámicamente
  registerReportedHandler(handler: IReportedMessageHandler) {
    this.reportedHandlers.push(handler);
  }

  registerTelemetryHandler(handler: ITelemetryMessageHandler) {
    this.telemetryHandlers.push(handler);
  }

  async onModuleInit() {
    await this.connect();
  }

  onModuleDestroy() {
    if (this.client) {
      this.client.end();
    }
  }

  private async connect(): Promise<void> {
    const host = this.configService.get<string>('MQTT_HOST') || 'mqtt-broker';
    const port = this.configService.get<number>('MQTT_PORT') || 1883;
    const url = `mqtt://${host}:${port}`;

    // Silenciar logs en entorno de testing
    const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
    
    if (!isTestEnv) {
      this.logger.log(`Intentando conectar a MQTT Broker en: ${url}`);
    }

    // Conexión
    this.client = mqtt.connect(url, {
      clientId: `nest_backend_${Math.random().toString(16).substr(2, 8)}`,
      clean: true, // Borrar sesiones anteriores
      reconnectPeriod: 1000, // Intentar reconectar cada segundo
    });

    this.client.on('connect', () => {
      this.isConnected = true;
      if (!isTestEnv) {
        this.logger.log('Conectado al MQTT Broker exitosamente.');
      }
      this.subscribeToTopics();
    });

    this.client.on('error', (err) => {
      if (!isTestEnv) {
        this.logger.error(`Error de conexión MQTT: ${err.message}`);
      }
      this.client.end(); // Finalizar cliente en caso de error grave
      this.isConnected = false;
    });

    this.client.on('reconnect', () => {
      if (!isTestEnv) {
        this.logger.warn('Reconectando al MQTT Broker...');
      }
    });
  }

  private subscribeToTopics() {
    if (!this.isConnected) return;

    const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;

    // Suscripción a la Telemetría (datos empíricos)
    this.client.subscribe(TELEMETRY_TOPIC, (err) => {
      if (!err) {
        if (!isTestEnv) {
          this.logger.log(`Suscrito a tópico de Telemetría: ${TELEMETRY_TOPIC}`);
        }
      } else {
        if (!isTestEnv) {
          this.logger.error(
            `Error al suscribirse a ${TELEMETRY_TOPIC}: ${err.message}`,
          );
        }
      }
    });

    // Suscripción al Gemelo Digital (estado reportado)
    this.client.subscribe(REPORTED_TOPIC, (err) => {
      if (!err) {
        if (!isTestEnv) {
          this.logger.log(`Suscrito a tópico Reportado: ${REPORTED_TOPIC}`);
        }
      } else {
        if (!isTestEnv) {
          this.logger.error(
            `Error al suscribirse a ${REPORTED_TOPIC}: ${err.message}`,
          );
        }
      }
    });

    // Manejador centralizado de mensajes
    this.client.on('message', (topic, payload) => {
      this.handleMessage(topic, payload.toString());
    });
  }

  /**
   * 🎯 Manejador de mensajes CENTRALIZADO usando handlers registrados
   */
  private handleMessage(topic: string, payload: string) {
    const payloadStr = payload.toString();
    this.logger.debug(
      `[MQTT RX] Tópico: ${topic}, Payload: ${payloadStr.substring(0, 50)}...`,
    );

    // 1. Delegar a handlers de Gemelo Digital para mensajes REPORTED
    if (topic.includes('/reported')) {
      this.reportedHandlers.forEach(handler => {
        handler.handleReportedMessage(topic, payloadStr);
      });
    }
    // 2. Delegar a handlers de Alertas para mensajes TELEMETRY
    else if (topic.includes('/telemetry')) {
      this.telemetryHandlers.forEach(handler => {
        handler.handleTelemetryMessage(topic, payloadStr);
      });
    }
  }

  /**
   * Implementación de IMessageBroker
   */
  async publish(
    topic: string,
    payload: string | object,
    options?: mqtt.IClientPublishOptions,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const isTestEnv = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID;
      
      if (!this.isConnected) {
        if (!isTestEnv) {
          this.logger.error(
            `No conectado a MQTT. No se pudo publicar en ${topic}.`,
          );
        }
        reject(new Error('MQTT not connected'));
        return;
      }

      const payloadStr =
        typeof payload === 'string' ? payload : JSON.stringify(payload);

      // Implementamos la retención por defecto, tal como lo discutimos para la persistencia
      const defaultOptions: mqtt.IClientPublishOptions = {
        qos: 1, // Asegurar la entrega
        retain: true, // Persistencia para el Gemelo Digital
        ...options,
      };

      this.client.publish(topic, payloadStr, defaultOptions, (err) => {
        if (err) {
          if (!isTestEnv) {
            this.logger.error(`Error publicando en ${topic}: ${err.message}`);
          }
          reject(err);
        } else {
          if (!isTestEnv) {
            this.logger.debug(`[MQTT TX] Publicado en ${topic}`);
          }
          resolve();
        }
      });
    });
  }

  async subscribe(topic: string, handler: MessageHandler): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.isConnected) {
        reject(new Error('MQTT not connected'));
        return;
      }

      this.client.subscribe(topic, (err) => {
        if (err) {
          reject(err);
        } else {
          // Registrar handler personalizado
          this.client.on('message', (messageTopic, payload) => {
            if (
              messageTopic === topic ||
              this.topicMatches(messageTopic, topic)
            ) {
              handler(messageTopic, payload.toString());
            }
          });
          resolve();
        }
      });
    });
  }

  private topicMatches(
    actualTopic: string,
    subscriptionTopic: string,
  ): boolean {
    const subscriptionParts = subscriptionTopic.split('/');
    const actualParts = actualTopic.split('/');

    if (subscriptionParts.length !== actualParts.length) {
      return false;
    }

    for (let i = 0; i < subscriptionParts.length; i++) {
      if (
        subscriptionParts[i] !== '+' &&
        subscriptionParts[i] !== actualParts[i]
      ) {
        return false;
      }
    }

    return true;
  }

  getClient(): MqttClient {
    return this.client;
  }
}

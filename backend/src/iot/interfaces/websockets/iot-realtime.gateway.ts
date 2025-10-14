import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger, Inject } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import type { IMessageBroker } from '../../../shared/interfaces/message-broker.interface';
import { MESSAGE_BROKER_TOKEN } from '../../../shared/interfaces/message-broker.interface';
import { GemeloDigitalService } from '../../gemelo-digital/gemelo-digital.service';

interface ClientSubscription {
  socketId: string;
  lugarId?: string;
  espacioId?: string;
  subscriptionType: 'telemetry' | 'alerts' | 'gemelo-digital' | 'dashboard';
}

interface DigitalTwinCommand {
  espacioId: string;
  siteId: string;
  command: string;
  data: any;
}

/**
 * 🌐 Gateway WebSocket para transmitir datos IoT en tiempo real
 * Actúa como puente entre MQTT y clientes frontend
 */
@WebSocketGateway({
  cors: {
    origin: [
      'http://localhost',
      'http://localhost:5173',
      'http://localhost:3000',
    ],
    credentials: true,
  },
  namespace: '/iot-realtime',
})
export class IotRealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(IotRealtimeGateway.name);
  private clientSubscriptions = new Map<string, ClientSubscription[]>();

  constructor(
    @Inject(MESSAGE_BROKER_TOKEN)
    private readonly messageBroker: IMessageBroker,
    private readonly gemeloDigitalService: GemeloDigitalService,
  ) {}

  // --- Lifecycle Hooks ---

  afterInit() {
    this.logger.log('🌐 IoT WebSocket Gateway initialized');
    this.setupMqttBridge();
  }

  handleConnection(client: Socket) {
    this.logger.log(`📱 Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`📱 Cliente desconectado: ${client.id}`);
    this.clientSubscriptions.delete(client.id);
  }

  // --- MQTT Bridge Setup ---

  private async setupMqttBridge() {
    try {
      // Intentar con retry si MQTT no está listo
      const maxRetries = 5;
      let retryCount = 0;
      
      while (retryCount < maxRetries) {
        try {
          // Suscribirse a todos los tópicos de telemetría para retransmitir
          await this.messageBroker.subscribe('frontend/+/telemetry/+/live', (topic, payload) => {
            this.handleTelemetryMessage(topic, payload);
          });

          // Suscribirse a alertas
          await this.messageBroker.subscribe('frontend/+/alerts/+/new', (topic, payload) => {
            this.handleAlertMessage(topic, payload, 'new');
          });

          await this.messageBroker.subscribe('frontend/+/alerts/+/resolved', (topic, payload) => {
            this.handleAlertMessage(topic, payload, 'resolved');
          });

          // Suscribirse a dashboard summaries
          await this.messageBroker.subscribe('frontend/+/dashboard/summary', (topic, payload) => {
            this.handleDashboardMessage(topic, payload);
          });

          this.logger.log('🔗 MQTT Bridge configurado exitosamente');
          break; // Salir del loop si todo fue exitoso
        } catch (error) {
          retryCount++;
          if (retryCount >= maxRetries) {
            throw error; // Re-lanzar el error si se agotaron los reintentos
          }
          this.logger.warn(`Reintento ${retryCount}/${maxRetries} para MQTT Bridge en 2 segundos...`);
          await new Promise(resolve => setTimeout(resolve, 2000)); // Esperar 2 segundos
        }
      }
    } catch (error) {
      this.logger.error('Error configurando MQTT Bridge después de todos los reintentos:', error);
      // No reintentar automáticamente más tarde con un timer
      setTimeout(() => {
        this.logger.log('🔄 Reintentando configuración MQTT Bridge...');
        this.setupMqttBridge();
      }, 10000); // Reintentar en 10 segundos
    }
  }

  // --- Message Handlers ---

  private handleTelemetryMessage(topic: string, payload: string) {
    try {
      this.logger.debug(`🔄 [WebSocket Gateway] Procesando telemetría - Topic: ${topic}`);
      
      // Parsear topic: frontend/{lugarId}/telemetry/{espacioId}/live
      const topicParts = topic.split('/');
      const lugarId = topicParts[1];
      const espacioId = topicParts[3];

      const data = JSON.parse(payload);
      this.logger.debug(`📊 [WebSocket Gateway] Datos telemetría: ${JSON.stringify(data)}`);

      // Enviar a clientes suscritos
      this.broadcastToSubscribedClients('telemetry', {
        type: 'telemetry_update',
        lugarId,
        espacioId,
        data,
        timestamp: new Date().toISOString(),
      }, lugarId, espacioId);

    } catch (error) {
      this.logger.error(`Error procesando telemetría: ${error.message}`);
    }
  }

  private handleAlertMessage(topic: string, payload: string, type: 'new' | 'resolved') {
    try {
      const topicParts = topic.split('/');
      const lugarId = topicParts[1];
      const espacioId = topicParts[3];

      const data = JSON.parse(payload);

      this.broadcastToSubscribedClients('alerts', {
        type: `alert_${type}`,
        lugarId,
        espacioId,
        data,
        timestamp: new Date().toISOString(),
      }, lugarId, espacioId);

    } catch (error) {
      this.logger.error(`Error procesando alerta: ${error.message}`);
    }
  }

  private handleDashboardMessage(topic: string, payload: string) {
    try {
      const topicParts = topic.split('/');
      const lugarId = topicParts[1];

      const data = JSON.parse(payload);

      this.broadcastToSubscribedClients('dashboard', {
        type: 'dashboard_update',
        lugarId,
        data,
        timestamp: new Date().toISOString(),
      }, lugarId);

    } catch (error) {
      this.logger.error(`Error procesando dashboard: ${error.message}`);
    }
  }

  // --- Client Subscriptions ---

  @SubscribeMessage('subscribe_telemetry')
  handleSubscribeTelemetry(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lugarId?: string; espacioId?: string }
  ) {
    const subscription: ClientSubscription = {
      socketId: client.id,
      lugarId: data.lugarId,
      espacioId: data.espacioId,
      subscriptionType: 'telemetry',
    };

    this.addClientSubscription(client.id, subscription);
    
    this.logger.log(`📡 Cliente ${client.id} suscrito a telemetría: lugar=${data.lugarId}, espacio=${data.espacioId}`);
    
    client.emit('subscription_confirmed', {
      type: 'telemetry',
      lugarId: data.lugarId,
      espacioId: data.espacioId,
    });
  }

  @SubscribeMessage('subscribe_alerts')
  handleSubscribeAlerts(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lugarId?: string; espacioId?: string }
  ) {
    const subscription: ClientSubscription = {
      socketId: client.id,
      lugarId: data.lugarId,
      espacioId: data.espacioId,
      subscriptionType: 'alerts',
    };

    this.addClientSubscription(client.id, subscription);
    
    this.logger.log(`🚨 Cliente ${client.id} suscrito a alertas: lugar=${data.lugarId}, espacio=${data.espacioId}`);
    
    client.emit('subscription_confirmed', {
      type: 'alerts',
      lugarId: data.lugarId,
      espacioId: data.espacioId,
    });
  }

  @SubscribeMessage('subscribe_gemelo_digital')
  handleSubscribeGemeloDigital(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { espacioId: string }
  ) {
    const subscription: ClientSubscription = {
      socketId: client.id,
      espacioId: data.espacioId,
      subscriptionType: 'gemelo-digital',
    };

    this.addClientSubscription(client.id, subscription);
    
    this.logger.log(`🤖 Cliente ${client.id} suscrito a gemelo digital: espacio=${data.espacioId}`);
    
    client.emit('subscription_confirmed', {
      type: 'gemelo_digital',
      espacioId: data.espacioId,
    });
  }

  @SubscribeMessage('digital_twin_command')
  async handleDigitalTwinCommand(
    @ConnectedSocket() client: Socket,
    @MessageBody() command: DigitalTwinCommand
  ) {
    try {
      this.logger.log(`🎛️ Comando gemelo digital recibido de ${client.id}: ${JSON.stringify(command)}`);
      
      // Procesar comando según el tipo
      const result = await this.processDigitalTwinCommand(command);
      
      client.emit('digital_twin_response', {
        success: true,
        command: command.command,
        espacioId: command.espacioId,
        result,
        timestamp: new Date().toISOString(),
      });

    } catch (error) {
      this.logger.error(`Error procesando comando gemelo digital: ${error.message}`);
      
      client.emit('digital_twin_response', {
        success: false,
        command: command.command,
        espacioId: command.espacioId,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  // --- Helper Methods ---

  private async processDigitalTwinCommand(command: DigitalTwinCommand) {
    // Implementación básica - retornar éxito
    return {
      message: `Comando ${command.command} procesado para espacio ${command.espacioId}`,
      data: command.data
    };
  }

  private addClientSubscription(clientId: string, subscription: ClientSubscription) {
    const existing = this.clientSubscriptions.get(clientId) || [];
    existing.push(subscription);
    this.clientSubscriptions.set(clientId, existing);
  }

  private broadcastToSubscribedClients(
    subscriptionType: string,
    message: any,
    lugarId?: string,
    espacioId?: string
  ) {
    this.clientSubscriptions.forEach((subscriptions, clientId) => {
      const matchingSubscriptions = subscriptions.filter(sub => {
        if (sub.subscriptionType !== subscriptionType) return false;
        if (lugarId && sub.lugarId && sub.lugarId !== lugarId) return false;
        if (espacioId && sub.espacioId && sub.espacioId !== espacioId) return false;
        return true;
      });

      if (matchingSubscriptions.length > 0) {
        this.server.to(clientId).emit(`telemetry_data`, message.data);
        this.logger.debug(`📤 Enviado a cliente ${clientId}: telemetry_data`);
      }
    });
  }
}
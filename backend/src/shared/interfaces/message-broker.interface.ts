/**
 * Puerto/Interface para el broker de mensajes
 * Define el contrato que debe cumplir cualquier implementación de messaging
 */
import type { MqttPayload } from '../types/mqtt-payload.type';

export interface IMessageBroker {
  /**
   * Publica un mensaje en un tópico
   */
  publish(topic: string, payload: MqttPayload, options?: Record<string, unknown>): Promise<void>;

  /**
   * Se suscribe a un tópico y ejecuta el handler cuando llegan mensajes
   */
  subscribe(topic: string, handler: MessageHandler): Promise<void>;

  /**
   * Obtiene el cliente nativo (para casos especiales)
   */
  getClient(): unknown;
}

/**
 * Tipo para el handler de mensajes
 */
export type MessageHandler = (
  topic: string,
  payload: string,
) => void | Promise<void>;

/**
 * Token de inyección de dependencias
 */
export const MESSAGE_BROKER_TOKEN = 'MESSAGE_BROKER';

/**
 * 📦 Archivo Barril para Interfaces Compartidas
 * 
 * Centraliza todas las exportaciones de interfaces compartidas
 * para simplificar las importaciones entre módulos.
 */

// 📡 Message Broker Interfaces
export type { IMessageBroker } from './message-broker.interface';
export { MESSAGE_BROKER_TOKEN } from './message-broker.interface';

// 🔄 IoT Message Handler Interfaces
export type { 
  ITelemetryMessageHandler,
  IReportedMessageHandler
} from './iot-message-handler.interface';
export { 
  IOT_REPORTED_HANDLER_TOKEN,
  IOT_TELEMETRY_HANDLER_TOKEN
} from './iot-message-handler.interface';
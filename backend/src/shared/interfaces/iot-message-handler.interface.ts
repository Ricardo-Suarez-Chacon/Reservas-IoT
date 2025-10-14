/**
 * Puerto/Interface para los manejadores de mensajes de estado reportado
 */
export interface IReportedMessageHandler {
  handleReportedMessage(topic: string, payload: string): Promise<void>;
}

/**
 * Puerto/Interface para los manejadores de mensajes de telemetría
 */
export interface ITelemetryMessageHandler {
  handleTelemetryMessage(topic: string, payload: string): Promise<void>;
}

/**
 * Interface combinada para casos que manejan ambos tipos
 */
export interface IIotMessageHandler extends IReportedMessageHandler {
  handleTelemetryMessage?(topic: string, payload: string): Promise<void>;
}

/**
 * Tokens de inyección
 */
export const IOT_REPORTED_HANDLER_TOKEN = 'IOT_REPORTED_HANDLER';
export const IOT_TELEMETRY_HANDLER_TOKEN = 'IOT_TELEMETRY_HANDLER';

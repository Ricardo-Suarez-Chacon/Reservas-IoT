/**
 * 📦 Archivo Barril para Use Cases del Módulo IoT
 * 
 * Centraliza todas las exportaciones de casos de uso IoT
 * para simplificar las importaciones.
 */

// 📡 Telemetry Use Cases
export { ProcessTelemetryUseCase } from './process-telemetry.use-case';

// 🔧 Device Management Use Cases
export { UpdateDeviceStateUseCase } from './update-device-state.use-case';
export { UpdateDeviceConfigurationUseCase } from './update-device-configuration.use-case';
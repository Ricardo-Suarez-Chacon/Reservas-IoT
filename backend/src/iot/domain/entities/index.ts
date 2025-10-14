/**
 * 📦 Archivo Barril para Entidades de Dominio del Módulo IoT
 * 
 * Centraliza todas las exportaciones de entidades IoT
 * para simplificar las importaciones.
 */

// 🚨 Alert Entities
export { Alerta, AlertaKind } from './alerta.entity';

// 📊 Telemetry Entities
export { TelemetryAggregations } from './telemetry-aggregation.entity';

// 🔌 Device Entities
export { DeviceDesired } from './device-desired.entity';
export { DeviceReported } from './device-reported.entity';
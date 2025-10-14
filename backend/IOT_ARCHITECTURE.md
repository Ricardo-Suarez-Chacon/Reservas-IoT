/**
 * 🏗️ Arquitectura IoT Completa con Historial
 * 
 * Sistema de 3 capas:
 * 1. Buffer en memoria (tiempo real)
 * 2. Datos brutos (historial completo)  
 * 3. Agregaciones precomputadas (analytics)
 */

interface IoTDataArchitecture {
  // 🔥 Capa 1: Tiempo Real (actual buffer)
  realTimeBuffer: Map<string, TelemetryData[]>; // 5 minutos
  
  // 📚 Capa 2: Historial Completo (NUEVO)
  rawDataTable: 'telemetry_raw';              // Todos los datos históricos
  
  // 📊 Capa 3: Agregaciones (NUEVO)
  aggregationTables: {
    hourly: 'telemetry_hourly';
    daily: 'telemetry_daily';
    monthly: 'telemetry_monthly';
  };
}

// Flujo de datos:
// MQTT → Buffer (5min) → Raw Table (∞) → Agregaciones (batch job)
//         ↓                ↓              ↓
//      Alertas         Análisis        Reportes
//      Dashboard       Patrones        BI/ML
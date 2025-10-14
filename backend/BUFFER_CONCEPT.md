/**
 * 📊 Estructura del Buffer de Telemetría
 * 
 * Ejemplo conceptual de cómo funcionaría el buffer en memoria
 */

interface BufferedTelemetryData {
  timestamp: Date;
  temp_c: number;
  humidity_pct: number;
  co2_ppm: number;
  occupancy: number;
  power_w: number;
}

// 🗄️ Buffer Global por Espacio
// Map<espacioId, Array<datos_últimos_5min>>
const telemetryBuffer = new Map<string, BufferedTelemetryData[]>();

// Ejemplo de contenido del buffer:
// espacioId: "abc-123" -> [
//   { timestamp: 2025-10-11T23:45:00Z, temp_c: 22.5, co2_ppm: 800, ... },
//   { timestamp: 2025-10-11T23:45:10Z, temp_c: 22.7, co2_ppm: 810, ... },
//   { timestamp: 2025-10-11T23:45:20Z, temp_c: 22.6, co2_ppm: 820, ... },
//   // ... más datos hasta 5 minutos atrás
// ]
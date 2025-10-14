/**
 * 🚨 Sistema de Alertas - Implementación Simplificada
 * 
 * Implementa las 3 reglas de la documentación:
 * 1. CO₂ Alto: > threshold por 5min → Abrir | <= threshold por 2min → Resolver
 * 2. Ocupación Máxima: > capacity por 2min → Abrir | <= capacity por 1min → Resolver  
 * 3. Ocupación Inesperada: fuera de horario por 10min → Abrir | == 0 por 5min → Resolver
 */

// Método a agregar en AlertasService
private async checkAllRules(espacioId: string, data: TelemetryData) {
  try {
    // Obtener agregaciones del buffer
    const aggregations = this.calculateAggregations(espacioId);
    
    // Para la prueba, usar valores por defecto si no hay configuración
    const co2Threshold = 1000; // ppm
    const capacity = 10;       // personas
    
    this.logger.debug(`🚨 Evaluando alertas para ${espacioId}:`, {
      avgCo2: aggregations.avgCo2,
      maxOccupancy: aggregations.maxOccupancy,
      co2Threshold,
      capacity
    });

    // 🚨 REGLA 1: CO₂ Alto
    if (aggregations.avgCo2 > co2Threshold) {
      this.logger.warn(`⚠️ CO₂ ALTO detectado: ${aggregations.avgCo2} > ${co2Threshold} ppm`);
      // TODO: Implementar lógica de ventanas de tiempo
    }

    // 👥 REGLA 2: Ocupación Máxima
    if (aggregations.maxOccupancy > capacity) {
      this.logger.warn(`⚠️ OCUPACIÓN MÁXIMA excedida: ${aggregations.maxOccupancy} > ${capacity} personas`);
      // TODO: Implementar lógica de ventanas de tiempo
    }

    // ⚠️ REGLA 3: Ocupación Inesperada (simplificada - solo fuera de horario)
    const hour = new Date().getHours();
    const isBusinessHours = hour >= 9 && hour < 18;
    
    if (!isBusinessHours && data.occupancy > 0) {
      this.logger.warn(`⚠️ OCUPACIÓN INESPERADA: ${data.occupancy} personas a las ${hour}:00h (fuera de horario 9-18h)`);
      // TODO: Implementar lógica de ventanas de tiempo
    }

  } catch (error) {
    this.logger.error(`Error evaluando reglas para ${espacioId}: ${error.message}`);
  }
}
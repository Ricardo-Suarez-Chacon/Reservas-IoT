import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Espacio } from '../../../booking/domain/entities/espacio.entity';
import { Lugar } from '../../../booking/domain/entities/lugar.entity';

@Entity('telemetry_aggregations')
export class TelemetryAggregations {
  // Usamos el ID del Espacio como Primary Key para la relación 1:1
  @PrimaryColumn({ name: 'espacio_id', type: 'uuid' })
  espacioId: string;

  @ManyToOne(() => Espacio, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'espacio_id' })
  espacio: Espacio;

  // ✅ NUEVO: ID del sitio/lugar desde el tópico MQTT
  @Column({ name: 'lugar_id', type: 'uuid', nullable: true })
  lugarId: string;

  @ManyToOne(() => Lugar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lugar_id' })
  lugar: Lugar;

  // ✅ Timestamp de la última actualización
  @Column({ name: 'timestamp_agregacion', type: 'timestamptz' })
  timestampAgregacion: Date;

  // ✅ AGREGACIONES para el dashboard (últimos valores)
  @Column({ name: 'latest_temp_c', type: 'decimal', precision: 5, scale: 2, nullable: true })
  latestTempC: number;

  @Column({ name: 'latest_humidity_pct', type: 'decimal', precision: 5, scale: 2, nullable: true })
  latestHumidityPct: number;

  @Column({ name: 'latest_co2_ppm', type: 'int', nullable: true })
  latestCo2Ppm: number;

  @Column({ name: 'latest_occupancy', type: 'int', nullable: true })
  latestOccupancy: number;

  @Column({ name: 'latest_power_w', type: 'int', nullable: true })
  latestPowerW: number;

  // ✅ Agregaciones por ventana de tiempo (para alertas)
  @Column({ name: 'avg_temp_5min', type: 'decimal', precision: 5, scale: 2, nullable: true })
  avgTemp5Min: number;

  @Column({ name: 'avg_co2_5min', type: 'int', nullable: true })
  avgCo25Min: number;

  @Column({ name: 'max_occupancy_5min', type: 'int', nullable: true })
  maxOccupancy5Min: number;

  // ✅ Contadores para reglas de alerta (stateful)
  @Column({ name: 'high_co2_duration_sec', type: 'int', default: 0 })
  highCo2DurationSec: number;

  @Column({ name: 'high_occupancy_duration_sec', type: 'int', default: 0 })
  highOccupancyDurationSec: number;

  @Column({ name: 'unexpected_occupancy_duration_sec', type: 'int', default: 0 })
  unexpectedOccupancyDurationSec: number;
}

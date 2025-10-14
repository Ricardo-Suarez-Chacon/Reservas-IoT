import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Espacio } from '../../../booking/domain/entities/espacio.entity';

@Entity('device_desired')
export class DeviceDesired {
  // Usamos el ID del Espacio como Primary Key para la relación 1:1
  @PrimaryColumn({ name: 'espacio_id', type: 'uuid' })
  espacioId: string;

  @OneToOne(() => Espacio, (espacio) => espacio.desiredConfig, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'espacio_id' })
  espacio: Espacio;

  // Configuración que se desea enviar al dispositivo (viene del UI del admin)
  @Column({ name: 'sampling_interval_sec', type: 'int', default: 60 })
  samplingIntervalSec: number;

  @Column({ name: 'co2_alert_threshold', type: 'int', default: 1000 })
  co2AlertThreshold: number; // Crítico para la alerta CO2
}

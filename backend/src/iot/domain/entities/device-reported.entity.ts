import { Entity, Column, PrimaryColumn } from 'typeorm';

@Entity('device_reported')
export class DeviceReported {
  // Usamos el ID del Espacio como Primary Key para la relación 1:1
  @PrimaryColumn({ name: 'espacio_id', type: 'uuid' })
  espacioId: string;

  // Estado que reporta el dispositivo
  @Column({ name: 'sampling_interval_sec', type: 'int', default: 60 })
  samplingIntervalSec: number;

  @Column({ name: 'firmware_version', type: 'varchar', nullable: true })
  firmwareVersion: string;

  @Column({ name: 'ts', type: 'timestamptz' })
  ts: Date; // Timestamp del último reporte
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { Lugar } from './lugar.entity';
import { Reserva } from './reserva.entity';
import { DeviceDesired } from '../../../iot/domain/entities/device-desired.entity';

@Entity('espacios')
export class Espacio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'lugar_id', type: 'uuid' })
  lugarId: string;

  @ManyToOne(() => Lugar, (lugar) => lugar.espacios, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lugar_id' })
  lugar: Lugar;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ type: 'int' })
  capacidad: number; // Crítico para la alerta OCCUPANCY_MAX

  @Column({ type: 'varchar', nullable: true })
  referencia: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @OneToMany(() => Reserva, (reserva) => reserva.espacio)
  reservas: Reserva[];

  // Relación 1:1 con la configuración IoT (Gemelo Digital)
  // Tendremos que crear DeviceDesired antes de que esto funcione completamente
  @OneToOne(() => DeviceDesired, (desired) => desired.espacio)
  desiredConfig: DeviceDesired;
}

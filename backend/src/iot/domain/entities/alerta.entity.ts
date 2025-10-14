import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm';
import { Espacio } from '../../../booking/domain/entities/espacio.entity';

export enum AlertaKind {
  CO2 = 'CO2',
  OCCUPANCY_MAX = 'OCCUPANCY_MAX',
  OCCUPANCY_UNEXPECTED = 'OCCUPANCY_UNEXPECTED',
}

@Entity('alerts')
@Index(['espacioId', 'kind', 'resolvedAt']) // Índice para búsqueda rápida de alertas activas
export class Alerta {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'espacio_id', type: 'uuid' })
  espacioId: string;

  @Column({ name: 'lugar_id', type: 'uuid' })
  lugarId: string;

  @ManyToOne(() => Espacio, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'espacio_id' })
  espacio: Espacio;

  @Column({ type: 'enum', enum: AlertaKind })
  kind: AlertaKind;

  @CreateDateColumn({ name: 'started_at', type: 'timestamptz' })
  startedAt: Date; // Timestamp cuando se detectó por primera vez (abrir)

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null; // Timestamp cuando se resolvió (cerrar)

  @Column({ name: 'meta_json', type: 'jsonb', nullable: true })
  metaJson: Record<string, unknown> | null; // Detalles como umbrales y valores
}

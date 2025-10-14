import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Espacio } from './espacio.entity';

@Entity('reservas')
@Index(['espacioId', 'fechaInicio', 'fechaFin'], { unique: true })
// Índice único simple para la combinación. La lógica de no-conflicto (superposición)
// se manejará en el Service.
export class Reserva {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'espacio_id', type: 'uuid' })
  espacioId: string;

  @ManyToOne(() => Espacio, (espacio) => espacio.reservas, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'espacio_id' })
  espacio: Espacio;

  @Column({ name: 'email_cliente', type: 'varchar' })
  emailCliente: string; // Identificador del cliente

  // Usamos 'timestamptz' para manejar las fechas con zona horaria
  @Column({ name: 'fecha_inicio', type: 'timestamptz' })
  fechaInicio: Date;

  @Column({ name: 'fecha_fin', type: 'timestamptz' })
  fechaFin: Date;

  @Column({ type: 'text', nullable: true })
  notas?: string;
}

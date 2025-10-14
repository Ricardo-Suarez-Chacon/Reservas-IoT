import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Espacio } from './espacio.entity';
import type { UbicacionType } from '../../../shared/types/geo-location.type';

@Entity('lugares')
export class Lugar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ name: 'sucursal_id', type: 'varchar', nullable: true })
  sucursalId: string; // ID de la cadena (ej. 'COWORKING_PTY')

  @Column({ type: 'varchar', length: 50 })
  pais: string;

  @Column({ type: 'varchar', length: 50 })
  ciudad: string;

  @Column({ name: 'tipo_edificacion', type: 'varchar', nullable: true })
  tipoEdificacion: string;

  // Ubicación (coordenadas o dirección)
  @Column({ type: 'jsonb', nullable: true })
  ubicacion: UbicacionType;

  @OneToMany(() => Espacio, (espacio) => espacio.lugar)
  espacios: Espacio[];
}

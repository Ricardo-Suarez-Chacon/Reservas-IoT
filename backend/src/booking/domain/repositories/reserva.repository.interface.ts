import { Reserva } from '../entities/reserva.entity';

/**
 * Interfaz para filtros avanzados de reservas
 */
export interface ReservasAdvancedFilters {
  email?: string;
  pais?: string;
  ciudad?: string;
  fechaInicio?: Date;
  fechaFin?: Date;
  lugarId?: string;
  espacioId?: string;
}

/**
 * Puerto/Interface para el repositorio de Reservas
 */
export interface IReservaRepository {
  findAll(options?: {
    page?: number;
    pageSize?: number;
  }): Promise<{ reservas: Reserva[]; total: number }>;
  findOne(id: string): Promise<Reserva | null>;
  findByEspacio(
    espacioId: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }>;
  findByCliente(
    emailCliente: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }>;
  findConflictingReservations(
    espacioId: string,
    startTime: Date,
    endTime: Date,
    excludeReservaId?: string,
  ): Promise<Reserva[]>;
  findByDateRange(
    startDate: Date,
    endDate: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }>;
  findWithAdvancedFilters(
    filters: ReservasAdvancedFilters,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }>;
  create(reserva: Partial<Reserva>): Promise<Reserva>;
  update(id: string, reserva: Partial<Reserva>): Promise<Reserva>;
  remove(id: string): Promise<void>;
}

export const RESERVA_REPOSITORY_TOKEN = 'RESERVA_REPOSITORY';

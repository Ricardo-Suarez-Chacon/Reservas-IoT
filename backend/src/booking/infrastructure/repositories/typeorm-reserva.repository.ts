import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Reserva } from '../../domain/entities/reserva.entity';
import { 
  IReservaRepository, 
  ReservasAdvancedFilters 
} from '../../domain/repositories/reserva.repository.interface';

/**
 * Implementación de infraestructura del repositorio de Reservas usando TypeORM
 */
@Injectable()
export class TypeOrmReservaRepository implements IReservaRepository {
  constructor(
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
  ) {}

  async findAll(options?: { page?: number; pageSize?: number }) {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [reservas, total] = await this.reservaRepository.findAndCount({
      skip: offset,
      take: pageSize,
      relations: ['espacio', 'espacio.lugar'],
      order: { fechaInicio: 'DESC' },
    });

    return { reservas, total };
  }

  async findOne(id: string): Promise<Reserva | null> {
    return await this.reservaRepository.findOne({
      where: { id },
      relations: ['espacio', 'espacio.lugar'],
    });
  }

  async findByEspacio(
    espacioId: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [reservas, total] = await this.reservaRepository.findAndCount({
      where: { espacioId },
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { fechaInicio: 'DESC' },
    });

    return { reservas, total };
  }

  async findByCliente(
    emailCliente: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [reservas, total] = await this.reservaRepository.findAndCount({
      where: { emailCliente },
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { fechaInicio: 'DESC' },
    });

    return { reservas, total };
  }

  async findConflictingReservations(
    espacioId: string,
    fechaInicio: Date,
    fechaFin: Date,
    excludeReservaId?: string,
  ): Promise<Reserva[]> {
    const queryBuilder = this.reservaRepository
      .createQueryBuilder('reserva')
      .where('reserva.espacioId = :espacioId', { espacioId })
      .andWhere(
        '(reserva.fechaInicio < :fechaFin AND reserva.fechaFin > :fechaInicio)',
        { fechaInicio, fechaFin },
      );

    if (excludeReservaId) {
      queryBuilder.andWhere('reserva.id != :excludeReservaId', {
        excludeReservaId,
      });
    }

    return await queryBuilder.getMany();
  }

  async findByDateRange(
    fechaInicio: Date,
    fechaFin: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [reservas, total] = await this.reservaRepository.findAndCount({
      where: {
        fechaInicio: MoreThanOrEqual(fechaInicio),
        fechaFin: LessThanOrEqual(fechaFin),
      },
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { fechaInicio: 'ASC' },
    });

    return { reservas, total };
  }

  async create(reserva: Partial<Reserva>): Promise<Reserva> {
    const newReserva = this.reservaRepository.create(reserva);
    return await this.reservaRepository.save(newReserva);
  }

  async update(id: string, reserva: Partial<Reserva>): Promise<Reserva> {
    await this.reservaRepository.update(id, reserva);
    const updatedReserva = await this.findOne(id);
    if (!updatedReserva) {
      throw new Error('Reserva not found after update');
    }
    return updatedReserva;
  }

  async remove(id: string): Promise<void> {
    await this.reservaRepository.delete(id);
  }

  /**
   * Búsqueda avanzada con múltiples filtros y joins optimizados
   */
  async findWithAdvancedFilters(
    filters: ReservasAdvancedFilters,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ reservas: Reserva[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    // Crear QueryBuilder con joins necesarios
    const queryBuilder = this.reservaRepository
      .createQueryBuilder('reserva')
      .leftJoinAndSelect('reserva.espacio', 'espacio')
      .leftJoinAndSelect('espacio.lugar', 'lugar')
      .orderBy('reserva.fechaInicio', 'DESC');

    // Aplicar filtros dinámicamente
    if (filters.email) {
      queryBuilder.andWhere('LOWER(reserva.emailCliente) LIKE LOWER(:email)', {
        email: `%${filters.email}%`,
      });
    }

    if (filters.espacioId) {
      queryBuilder.andWhere('reserva.espacioId = :espacioId', {
        espacioId: filters.espacioId,
      });
    }

    if (filters.lugarId) {
      queryBuilder.andWhere('lugar.id = :lugarId', {
        lugarId: filters.lugarId,
      });
    }

    if (filters.pais) {
      queryBuilder.andWhere('LOWER(lugar.pais) = LOWER(:pais)', {
        pais: filters.pais,
      });
    }

    if (filters.ciudad) {
      queryBuilder.andWhere('LOWER(lugar.ciudad) = LOWER(:ciudad)', {
        ciudad: filters.ciudad,
      });
    }

    if (filters.fechaInicio) {
      queryBuilder.andWhere('reserva.fechaInicio >= :fechaInicio', {
        fechaInicio: filters.fechaInicio,
      });
    }

    if (filters.fechaFin) {
      queryBuilder.andWhere('reserva.fechaFin <= :fechaFin', {
        fechaFin: filters.fechaFin,
      });
    }

    // Obtener total para paginación
    const total = await queryBuilder.getCount();

    // Aplicar paginación y obtener resultados
    const reservas = await queryBuilder
      .skip(offset)
      .take(pageSize)
      .getMany();

    return { reservas, total };
  }
}

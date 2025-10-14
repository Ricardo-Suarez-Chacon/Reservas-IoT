import { Injectable, Inject } from '@nestjs/common';
import type { 
  IReservaRepository, 
  ReservasAdvancedFilters 
} from '../../domain/repositories/reserva.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from '../../domain/repositories/reserva.repository.interface';
import { Reserva } from '../../domain/entities/reserva.entity';

export interface GetReservasQuery {
  page?: number;
  pageSize?: number;
  filters?: ReservasAdvancedFilters;
}

/**
 * Caso de uso para obtener reservas con paginación
 */
@Injectable()
export class GetReservasUseCase {
  constructor(
    @Inject(RESERVA_REPOSITORY_TOKEN)
    private readonly reservaRepository: IReservaRepository,
  ) {}

  async execute(
    query: GetReservasQuery,
  ): Promise<{ reservas: Reserva[]; total: number }> {
    const { page, pageSize, filters } = query;
    
    // Si hay filtros, usar búsqueda avanzada
    if (filters && Object.keys(filters).length > 0) {
      return await this.reservaRepository.findWithAdvancedFilters(
        filters,
        { page, pageSize }
      );
    }
    
    // Si no hay filtros, usar método básico
    return await this.reservaRepository.findAll({ page, pageSize });
  }
}

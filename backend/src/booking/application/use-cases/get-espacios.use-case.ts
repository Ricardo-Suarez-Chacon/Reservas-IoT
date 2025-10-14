import { Injectable, Inject } from '@nestjs/common';
import type { 
  IEspacioRepository, 
  EspacioQueryOptions, 
  PaginatedEspaciosResult 
} from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import { GetEspaciosQueryDto } from '../dto/get-espacios-query.dto';
import { 
  GetEspaciosResponseDto, 
  EspaciosPaginationMetaDto, 
  EspaciosFilterInfoDto 
} from '../dto/get-espacios-response.dto';

/**
 * 🏠 Caso de uso para obtener espacios con funcionalidades avanzadas
 * 
 * Soporta filtrado por lugar, paginación y opciones de carga
 */
@Injectable()
export class GetEspaciosUseCase {
  constructor(
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
  ) {}

  /**
   * Ejecuta la consulta de espacios con opciones avanzadas
   */
  async execute(query: GetEspaciosQueryDto): Promise<GetEspaciosResponseDto> {
    const startTime = Date.now();

    // Preparar opciones para el repositorio
    const options: EspacioQueryOptions = {
      page: query.page || 1,
      per_page: query.per_page || 20,
      lugarId: query.lugarId,
      includeLugar: query.includeLugar !== false, // Por defecto true
    };

    // Ejecutar consulta
    const result: PaginatedEspaciosResult = await this.espacioRepository.findAll(options);
    
    const executionTime = Date.now() - startTime;

    // Construir metadatos de paginación
    const pagination: EspaciosPaginationMetaDto = {
      currentPage: result.page,
      perPage: result.per_page,
      total: result.total,
      totalPages: result.totalPages,
      hasPrevious: result.hasPrevious,
      hasNext: result.hasNext,
      previousPage: result.hasPrevious ? result.page - 1 : null,
      nextPage: result.hasNext ? result.page + 1 : null,
    };

    // Construir información de filtros
    const filters: EspaciosFilterInfoDto = this.buildFilterInfo(query, result.espacios);

    // Construir información adicional de la consulta
    let queryInfo: string | undefined;
    if (query.lugarId) {
      const lugarNombre = result.espacios.length > 0 && result.espacios[0].lugar 
        ? result.espacios[0].lugar.nombre 
        : 'lugar específico';
      queryInfo = `Espacios filtrados por lugar: ${lugarNombre}`;
    } else {
      queryInfo = 'Todos los espacios disponibles';
    }

    // Construir respuesta completa
    const response: GetEspaciosResponseDto = {
      data: result.espacios,
      pagination,
      filters,
      timestamp: new Date().toISOString(),
      executionTimeMs: executionTime,
      queryInfo,
    };

    return response;
  }

  /**
   * Construye información de filtros aplicados
   */
  private buildFilterInfo(query: GetEspaciosQueryDto, espacios: any[]): EspaciosFilterInfoDto {
    const filters: EspaciosFilterInfoDto = {
      hasFilters: false,
    };

    // Verificar filtro por lugar
    if (query.lugarId) {
      filters.lugarId = query.lugarId;
      filters.hasFilters = true;
      
      // Intentar obtener el nombre del lugar desde los resultados
      if (espacios.length > 0 && espacios[0].lugar) {
        filters.lugarNombre = espacios[0].lugar.nombre;
        filters.description = `Espacios del lugar: ${espacios[0].lugar.nombre}`;
      } else {
        filters.description = `Espacios del lugar con ID: ${query.lugarId}`;
      }
    }

    if (!filters.hasFilters) {
      filters.description = 'Sin filtros aplicados - mostrando todos los espacios';
    }

    return filters;
  }
}

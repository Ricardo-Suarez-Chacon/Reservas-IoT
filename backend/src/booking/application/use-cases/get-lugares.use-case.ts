import { Injectable, Inject } from '@nestjs/common';
import type { 
  ILugarRepository, 
  LugarQueryOptions, 
  PaginatedLugaresResult 
} from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { GetLugaresQueryDto } from '../dto/get-lugares-query.dto';
import { 
  GetLugaresResponseDto, 
  PaginationMetaDto, 
  SortInfoDto, 
  FilterInfoDto 
} from '../dto/get-lugares-response.dto';

/**
 * 📍 Caso de uso para obtener lugares con funcionalidades avanzadas
 * 
 * Soporta paginación, ordenamiento, filtros y búsqueda libre
 */
@Injectable()
export class GetLugaresUseCase {
  constructor(
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  /**
   * Ejecuta la consulta de lugares con opciones avanzadas
   */
  async execute(query: GetLugaresQueryDto): Promise<GetLugaresResponseDto> {
    const startTime = Date.now();

    // Preparar opciones para el repositorio
    const options: LugarQueryOptions = {
      page: query.page || 1,
      per_page: query.per_page || 20,
      orderBy: query.orderBy,
      pais: query.pais,
      ciudad: query.ciudad,
      tipoEdificacion: query.tipoEdificacion,
      search: query.search,
    };

    // Ejecutar consulta
    const result: PaginatedLugaresResult = await this.lugarRepository.findAll(options);
    
    const executionTime = Date.now() - startTime;

    // Construir metadatos de paginación
    const pagination: PaginationMetaDto = {
      currentPage: result.page,
      perPage: result.per_page,
      total: result.total,
      totalPages: result.totalPages,
      hasPrevious: result.hasPrevious,
      hasNext: result.hasNext,
      previousPage: result.hasPrevious ? result.page - 1 : null,
      nextPage: result.hasNext ? result.page + 1 : null,
    };

    // Construir información de ordenamiento (si existe)
    let sort: SortInfoDto | undefined;
    if (query.orderBy) {
      sort = this.buildSortInfo(query.orderBy);
    }

    // Construir información de filtros
    const filters: FilterInfoDto = this.buildFilterInfo(query);

    // Construir respuesta completa
    const response: GetLugaresResponseDto = {
      data: result.lugares,
      pagination,
      sort,
      filters,
      timestamp: new Date().toISOString(),
      executionTimeMs: executionTime,
    };

    return response;
  }

  /**
   * Construye información detallada del ordenamiento aplicado
   */
  private buildSortInfo(orderBy: string): SortInfoDto {
    const fields: string[] = [];
    const directions: string[] = [];
    
    // Parsear string de ordenamiento: "campo1:asc,campo2:desc"
    const sortParts = orderBy.split(',').map(part => part.trim());
    
    for (const part of sortParts) {
      if (part.includes(':')) {
        const [field, direction] = part.split(':');
        fields.push(field.trim());
        directions.push(direction.trim().toLowerCase());
      } else {
        fields.push(part);
        directions.push('asc'); // Por defecto ascendente
      }
    }

    return {
      fields,
      directions,
      description: fields.map((field, index) => 
        `${field}:${directions[index]}`
      ).join(', ')
    };
  }

  /**
   * Construye información de filtros aplicados
   */
  private buildFilterInfo(query: GetLugaresQueryDto): FilterInfoDto {
    const filters: FilterInfoDto = {
      hasFilters: false,
      activeFiltersCount: 0,
    };

    // Verificar filtros activos
    if (query.pais) {
      filters.pais = query.pais;
      filters.activeFiltersCount++;
    }

    if (query.ciudad) {
      filters.ciudad = query.ciudad;
      filters.activeFiltersCount++;
    }

    if (query.tipoEdificacion) {
      filters.tipoEdificacion = query.tipoEdificacion;
      filters.activeFiltersCount++;
    }

    if (query.search) {
      filters.search = query.search;
      filters.activeFiltersCount++;
    }

    filters.hasFilters = filters.activeFiltersCount > 0;

    return filters;
  }
}

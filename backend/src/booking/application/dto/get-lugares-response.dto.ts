import { ApiProperty } from '@nestjs/swagger';
import { Lugar } from '../../domain/entities/lugar.entity';

/**
 * 📊 Información de paginación para respuestas
 * 
 * Proporciona metadatos sobre el estado actual de la paginación
 */
export class PaginationMetaDto {
  @ApiProperty({
    description: 'Página actual',
    example: 1,
    type: 'integer'
  })
  currentPage: number;

  @ApiProperty({
    description: 'Elementos por página',
    example: 20,
    type: 'integer'
  })
  perPage: number;

  @ApiProperty({
    description: 'Total de elementos encontrados',
    example: 150,
    type: 'integer'
  })
  total: number;

  @ApiProperty({
    description: 'Total de páginas disponibles',
    example: 8,
    type: 'integer'
  })
  totalPages: number;

  @ApiProperty({
    description: 'Indica si existe una página anterior',
    example: false,
    type: 'boolean'
  })
  hasPrevious: boolean;

  @ApiProperty({
    description: 'Indica si existe una página siguiente',
    example: true,
    type: 'boolean'
  })
  hasNext: boolean;

  @ApiProperty({
    description: 'Número de la página anterior (si existe)',
    example: null,
    type: 'integer',
    nullable: true
  })
  previousPage: number | null;

  @ApiProperty({
    description: 'Número de la página siguiente (si existe)',
    example: 2,
    type: 'integer',
    nullable: true
  })
  nextPage: number | null;
}

/**
 * 🔄 Información de ordenamiento aplicado
 * 
 * Describe cómo están ordenados los resultados
 */
export class SortInfoDto {
  @ApiProperty({
    description: 'Campo(s) utilizados para ordenar',
    example: ['pais', 'ciudad'],
    type: [String]
  })
  fields: string[];

  @ApiProperty({
    description: 'Dirección(es) de ordenamiento',
    example: ['asc', 'asc'],
    type: [String]
  })
  directions: string[];

  @ApiProperty({
    description: 'Representación textual del ordenamiento',
    example: 'pais:asc, ciudad:asc',
    type: 'string'
  })
  description: string;
}

/**
 * 🎯 Filtros aplicados en la consulta
 * 
 * Describe qué filtros están activos
 */
export class FilterInfoDto {
  @ApiProperty({
    description: 'Filtro por país (si está activo)',
    example: 'Colombia',
    type: 'string',
    required: false
  })
  pais?: string;

  @ApiProperty({
    description: 'Filtro por ciudad (si está activo)',
    example: 'Bogotá',
    type: 'string',
    required: false
  })
  ciudad?: string;

  @ApiProperty({
    description: 'Filtro por tipo de edificación (si está activo)',
    example: 'Edificio',
    type: 'string',
    required: false
  })
  tipoEdificacion?: string;

  @ApiProperty({
    description: 'Término de búsqueda libre (si está activo)',
    example: 'Torre',
    type: 'string',
    required: false
  })
  search?: string;

  @ApiProperty({
    description: 'Indica si hay filtros activos',
    example: true,
    type: 'boolean'
  })
  hasFilters: boolean;

  @ApiProperty({
    description: 'Número de filtros activos',
    example: 2,
    type: 'integer'
  })
  activeFiltersCount: number;
}

/**
 * 📍 Respuesta completa para consulta de lugares
 * 
 * Incluye datos, paginación y metadatos de la consulta
 */
export class GetLugaresResponseDto {
  @ApiProperty({
    description: 'Lista de lugares encontrados',
    type: [Lugar],
    isArray: true
  })
  data: Lugar[];

  @ApiProperty({
    description: 'Información de paginación',
    type: PaginationMetaDto
  })
  pagination: PaginationMetaDto;

  @ApiProperty({
    description: 'Información de ordenamiento aplicado',
    type: SortInfoDto,
    required: false
  })
  sort?: SortInfoDto;

  @ApiProperty({
    description: 'Filtros aplicados en la consulta',
    type: FilterInfoDto,
    required: false
  })
  filters?: FilterInfoDto;

  @ApiProperty({
    description: 'Timestamp de la consulta',
    example: '2024-01-15T10:30:00.000Z',
    type: 'string',
    format: 'date-time'
  })
  timestamp: string;

  @ApiProperty({
    description: 'Tiempo de ejecución de la consulta en milisegundos',
    example: 45,
    type: 'integer'
  })
  executionTimeMs: number;
}
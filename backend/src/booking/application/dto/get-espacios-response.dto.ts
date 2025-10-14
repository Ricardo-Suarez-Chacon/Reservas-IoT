import { ApiProperty } from '@nestjs/swagger';
import { Espacio } from '../../domain/entities/espacio.entity';

/**
 * 📊 Información de paginación para respuestas de espacios
 */
export class EspaciosPaginationMetaDto {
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
    description: 'Total de espacios encontrados',
    example: 45,
    type: 'integer'
  })
  total: number;

  @ApiProperty({
    description: 'Total de páginas disponibles',
    example: 3,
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
 * 🎯 Filtros aplicados en la consulta de espacios
 */
export class EspaciosFilterInfoDto {
  @ApiProperty({
    description: 'ID del lugar filtrado (si está activo)',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    type: 'string',
    required: false
  })
  lugarId?: string;

  @ApiProperty({
    description: 'Nombre del lugar filtrado (si está disponible)',
    example: 'Torre Empresarial Colombia',
    type: 'string',
    required: false
  })
  lugarNombre?: string;

  @ApiProperty({
    description: 'Indica si hay filtros activos',
    example: true,
    type: 'boolean'
  })
  hasFilters: boolean;

  @ApiProperty({
    description: 'Descripción textual de los filtros aplicados',
    example: 'Espacios del lugar: Torre Empresarial Colombia',
    type: 'string',
    required: false
  })
  description?: string;
}

/**
 * 🏠 Respuesta completa para consulta de espacios
 * 
 * Incluye datos, paginación y metadatos de la consulta
 */
export class GetEspaciosResponseDto {
  @ApiProperty({
    description: 'Lista de espacios encontrados',
    type: [Espacio],
    isArray: true
  })
  data: Espacio[];

  @ApiProperty({
    description: 'Información de paginación',
    type: EspaciosPaginationMetaDto
  })
  pagination: EspaciosPaginationMetaDto;

  @ApiProperty({
    description: 'Filtros aplicados en la consulta',
    type: EspaciosFilterInfoDto,
    required: false
  })
  filters?: EspaciosFilterInfoDto;

  @ApiProperty({
    description: 'Timestamp de la consulta',
    example: '2024-01-15T10:30:00.000Z',
    type: 'string',
    format: 'date-time'
  })
  timestamp: string;

  @ApiProperty({
    description: 'Tiempo de ejecución de la consulta en milisegundos',
    example: 25,
    type: 'integer'
  })
  executionTimeMs: number;

  @ApiProperty({
    description: 'Información adicional sobre la consulta',
    example: 'Espacios filtrados por lugar específico',
    type: 'string',
    required: false
  })
  queryInfo?: string;
}
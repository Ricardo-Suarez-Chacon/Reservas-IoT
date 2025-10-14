import { ApiPropertyOptional } from '@nestjs/swagger';
import { 
  IsOptional, 
  IsString, 
  IsDateString, 
  IsUUID, 
  IsInt, 
  Min, 
  Max,
  Length 
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO para filtros avanzados de reservas
 */
export class GetReservasFilterDto {
  // Paginación
  @ApiPropertyOptional({
    description: 'Número de página (desde 1)',
    example: 1,
    minimum: 1
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Registros por página',
    example: 10,
    minimum: 1,
    maximum: 100
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(100)
  per_page?: number = 10;

  // Filtros de búsqueda
  @ApiPropertyOptional({
    description: 'Filtro por email del cliente (búsqueda parcial, case-insensitive)',
    example: 'ricardo@example.com'
  })
  @IsOptional()
  @IsString()
  @Length(3, 100)
  email?: string;

  @ApiPropertyOptional({
    description: 'Filtro exacto por país del lugar',
    example: 'Colombia'
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  pais?: string;

  @ApiPropertyOptional({
    description: 'Filtro exacto por ciudad del lugar',
    example: 'Medellín'
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  ciudad?: string;

  @ApiPropertyOptional({
    description: 'Filtro por reservas desde esta fecha (formato ISO: YYYY-MM-DD)',
    example: '2025-10-01'
  })
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional({
    description: 'Filtro por reservas hasta esta fecha (formato ISO: YYYY-MM-DD)',
    example: '2025-10-31'
  })
  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @ApiPropertyOptional({
    description: 'Filtro por lugar específico',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'
  })
  @IsOptional()
  @IsUUID()
  lugarId?: string;

  @ApiPropertyOptional({
    description: 'Filtro por espacio específico',
    example: '88888888-9999-aaaa-bbbb-cccccccccccc'
  })
  @IsOptional()
  @IsUUID()
  espacioId?: string;
}

/**
 * Interfaz para filtros procesados internamente
 */
export interface ReservasFilters {
  email?: string;
  pais?: string;
  ciudad?: string;
  fechaInicio?: Date;
  fechaFin?: Date;
  lugarId?: string;
  espacioId?: string;
}

/**
 * Interfaz para opciones de paginación
 */
export interface PaginationOptions {
  page: number;
  pageSize: number;
}
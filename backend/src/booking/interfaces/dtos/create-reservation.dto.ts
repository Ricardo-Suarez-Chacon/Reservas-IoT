import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, IsOptional, IsNumber, IsPositive, MaxLength } from 'class-validator';

/**
 * DTO para crear nuevas reservas
 */
export class CreateReservationDto {
  @ApiProperty({ 
    description: 'ID del espacio a reservar', 
    example: '550e8400-e29b-41d4-a716-446655440000' 
  })
  @IsString()
  @IsNotEmpty()
  espacioId: string;

  @ApiProperty({ 
    description: 'Email del cliente', 
    example: 'cliente@ejemplo.com' 
  })
  @IsEmail()
  emailCliente: string;

  @ApiProperty({ 
    description: 'Fecha y hora de inicio', 
    example: '2024-12-23T14:00:00.000Z' 
  })
  @IsString()
  @IsNotEmpty()
  fechaInicio: string;

  @ApiProperty({ 
    description: 'Fecha y hora de fin', 
    example: '2024-12-23T16:00:00.000Z' 
  })
  @IsString()
  @IsNotEmpty()
  fechaFin: string;

  @ApiProperty({ 
    description: 'Título de la reserva', 
    example: 'Reunión de equipo',
    required: false 
  })
  @IsOptional()
  @IsString()
  titulo?: string;

  @ApiProperty({ 
    description: 'Descripción de la reserva', 
    example: 'Reunión semanal del equipo de desarrollo',
    required: false 
  })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({ 
    description: 'Nombre del organizador', 
    example: 'Juan Pérez',
    required: false 
  })
  @IsOptional()
  @IsString()
  organizador?: string;

  @ApiProperty({ 
    description: 'Contacto del organizador', 
    example: 'juan@empresa.com',
    required: false 
  })
  @IsOptional()
  @IsEmail()
  contactoOrganizador?: string;

  @ApiProperty({ 
    description: 'Número de participantes', 
    example: 8,
    required: false 
  })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  numeroParticipantes?: number;

  @ApiProperty({ 
    description: 'Notas adicionales para la reserva (máximo 300 palabras)', 
    example: 'Reunión de planificación estratégica. Requerirá proyector y coffee break.',
    required: false,
    maxLength: 1500 
  })
  @IsOptional()
  @IsString()
  @MaxLength(1500, { message: 'notas no puede exceder las 300 palabras (~1500 caracteres)' })
  notas?: string;
}
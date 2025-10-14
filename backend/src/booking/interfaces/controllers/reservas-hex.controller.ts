import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpCode,
  ParseUUIDPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';

// Use cases
import {
  CreateReservationUseCase,
  GetReservasUseCase,
  GetReservaByIdUseCase,
  UpdateReservationUseCase,
  CancelReservationUseCase,
} from '../../application/use-cases';

// DTOs
import { CreateReservationDto } from '../dtos/create-reservation.dto';
import { UpdateReservationDto } from '../dtos/booking.dto';
import { GetReservasFilterDto } from '../dtos/get-reservas-filter.dto';

// Types
import type { UpdateReservaCommand } from '../../../shared/types/reserva-commands.type';

// Swagger Documentation
import { ReservasSwaggerDocs } from '../docs/reservas.swagger';

/**
 * 📅 Controlador hexagonal para reservas
 * 
 * Gestión completa del ciclo de vida de reservas.
 * Implementa arquitectura hexagonal con casos de uso específicos.
 */
@ApiTags('reservas')
@ApiSecurity('X-API-KEY')
@Controller('booking/reservas')
export class ReservasCleanController {
  constructor(
    private readonly createReservationUseCase: CreateReservationUseCase,
    private readonly getReservasUseCase: GetReservasUseCase,
    private readonly getReservaByIdUseCase: GetReservaByIdUseCase,
    private readonly updateReservationUseCase: UpdateReservationUseCase,
    private readonly cancelReservationUseCase: CancelReservationUseCase,
  ) {}

  /**
   * 🆕 Crear nueva reserva
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createReservation(@Body() createReservationDto: CreateReservationDto) {
    return this.createReservationUseCase.execute({
      espacioId: createReservationDto.espacioId,
      emailCliente: createReservationDto.emailCliente,
      fechaInicio: new Date(createReservationDto.fechaInicio),
      fechaFin: new Date(createReservationDto.fechaFin),
      notas: createReservationDto.notas,
    });
  }

  /**
   * 📋 Listar reservas del sistema con filtros avanzados
   */
  @Get()
  @ReservasSwaggerDocs.getReservas.operation
  @ReservasSwaggerDocs.getReservas.query.page
  @ReservasSwaggerDocs.getReservas.query.pageSize
  @ReservasSwaggerDocs.getReservas.responses.success
  @ReservasSwaggerDocs.commonResponses.unauthorized
  async getReservas(@Query() filterDto: GetReservasFilterDto) {
    const { page, per_page, ...filters } = filterDto;
    
    // Convertir fechas de string a Date si están presentes
    const processedFilters: any = { ...filters };
    if (filters.fechaInicio) {
      processedFilters.fechaInicio = new Date(filters.fechaInicio);
    }
    if (filters.fechaFin) {
      processedFilters.fechaFin = new Date(filters.fechaFin);
    }
    
    // Filtrar propiedades undefined
    const cleanFilters = Object.fromEntries(
      Object.entries(processedFilters).filter(([_, value]) => value !== undefined)
    );
    
    const result = await this.getReservasUseCase.execute({
      page,
      pageSize: per_page,
      filters: Object.keys(cleanFilters).length > 0 ? cleanFilters : undefined,
    });

    // Formatear respuesta con metadatos
    return {
      reservas: result.reservas,
      total: result.total,
      pagination: {
        currentPage: page || 1,
        perPage: per_page || 10,
        total: result.total,
        totalPages: Math.ceil(result.total / (per_page || 10)),
      },
      filters: cleanFilters,
    };
  }

  /**
   * 🔍 Buscar reserva específica
   */
  @Get(':id')
  @ReservasSwaggerDocs.getReservaById.operation
  @ReservasSwaggerDocs.getReservaById.params.id
  @ReservasSwaggerDocs.getReservaById.responses.success
  @ReservasSwaggerDocs.getReservaById.responses.notFound
  @ReservasSwaggerDocs.commonResponses.unauthorized
  async getReservaById(@Param('id', ParseUUIDPipe) id: string) {
    return this.getReservaByIdUseCase.execute(id);
  }

  /**
   * 🔄 Modificar/reprogramar reserva
   */
  @Put(':id')
  @ReservasSwaggerDocs.updateReserva.operation
  @ReservasSwaggerDocs.getReservaById.params.id
  @ReservasSwaggerDocs.updateReserva.responses.success
  @ReservasSwaggerDocs.getReservaById.responses.notFound
  @ReservasSwaggerDocs.updateReserva.responses.conflict
  @ReservasSwaggerDocs.commonResponses.badRequest
  @ReservasSwaggerDocs.commonResponses.unauthorized
  async updateReserva(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateReservationDto: UpdateReservationDto,
  ) {
    const command: UpdateReservaCommand = {
      reservaId: id,
      usuarioEmail: updateReservationDto.emailCliente,
    };
    
    // Convert string dates to Date objects if present
    if (updateReservationDto.fechaInicio) {
      command.fechaInicio = new Date(updateReservationDto.fechaInicio);
    }
    if (updateReservationDto.fechaFin) {
      command.fechaFin = new Date(updateReservationDto.fechaFin);
    }
    
    // Agregar notas si están presentes
    if (updateReservationDto.notas !== undefined) {
      command.notas = updateReservationDto.notas;
    }
    
    return this.updateReservationUseCase.execute(command);
  }

  /**
   * ❌ Cancelar reserva
   */
  @Delete(':id/cancel')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ReservasSwaggerDocs.cancelReserva.operation
  @ReservasSwaggerDocs.cancelReserva.params.id
  @ReservasSwaggerDocs.cancelReserva.responses.success
  @ReservasSwaggerDocs.cancelReserva.responses.notFound
  @ReservasSwaggerDocs.cancelReserva.responses.conflict
  @ReservasSwaggerDocs.cancelReserva.responses.forbidden
  @ReservasSwaggerDocs.commonResponses.unauthorized
  async cancelReserva(@Param('id', ParseUUIDPipe) id: string) {
    return this.cancelReservationUseCase.execute(id);
  }
}
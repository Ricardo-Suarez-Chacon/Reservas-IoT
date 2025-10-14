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
} from '@nestjs/common';
import { ApiTags, ApiSecurity } from '@nestjs/swagger';

// Use cases
import {
  CreateLugarUseCase,
  GetLugaresUseCase,
  GetLugarByIdUseCase,
  UpdateLugarUseCase,
  DeleteLugarUseCase,
} from '../../application/use-cases';

// DTOs
import { CreateLugarDto, UpdateLugarDto } from '../dtos/booking.dto';
import { GetLugaresQueryDto } from '../../application/dto/get-lugares-query.dto';
import { GetLugaresResponseDto } from '../../application/dto/get-lugares-response.dto';

// Swagger Documentation
import { LugaresSwaggerDocs } from '../docs/lugares.swagger';

/**
 * 🏢 Controlador hexagonal para lugares 
 * 
 * Gestión completa de ubicaciones físicas donde se pueden crear espacios reservables.
 * Implementa arquitectura hexagonal con casos de uso como puerto de entrada.
 */
@ApiTags('lugares')
@ApiSecurity('X-API-KEY')
@Controller('booking/lugares')
export class LugaresHexController {
  constructor(
    private readonly createLugarUseCase: CreateLugarUseCase,
    private readonly getLugaresUseCase: GetLugaresUseCase,
    private readonly getLugarByIdUseCase: GetLugarByIdUseCase,
    private readonly updateLugarUseCase: UpdateLugarUseCase,
    private readonly deleteLugarUseCase: DeleteLugarUseCase,
  ) {}

  /**
   * 🏢 Crear nuevo lugar físico
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @LugaresSwaggerDocs.createLugar.operation
  @LugaresSwaggerDocs.createLugar.responses.created
  @LugaresSwaggerDocs.createLugar.responses.badRequest  
  @LugaresSwaggerDocs.createLugar.responses.unauthorized
  async createLugar(@Body() createLugarDto: CreateLugarDto) {
    return this.createLugarUseCase.execute(createLugarDto);
  }

  /**
   * 📋 Obtener lugares con opciones avanzadas
   * 
   * Soporta paginación, ordenamiento, filtros y búsqueda libre:
   * - GET /lugares                              // Todos (compatible)
   * - GET /lugares?page=1&per_page=20          // Paginado
   * - GET /lugares?orderBy=pais,ciudad         // Ordenado
   * - GET /lugares?page=1&per_page=20&orderBy=pais,ciudad  // Completo
   */
  @Get()
  @LugaresSwaggerDocs.getLugares.operation
  @LugaresSwaggerDocs.getLugares.queries.page
  @LugaresSwaggerDocs.getLugares.queries.per_page
  @LugaresSwaggerDocs.getLugares.queries.orderBy
  @LugaresSwaggerDocs.getLugares.queries.pais
  @LugaresSwaggerDocs.getLugares.queries.ciudad
  @LugaresSwaggerDocs.getLugares.queries.tipoEdificacion
  @LugaresSwaggerDocs.getLugares.queries.search
  @LugaresSwaggerDocs.getLugares.responses.success
  @LugaresSwaggerDocs.createLugar.responses.unauthorized
  async getLugares(@Query() query: GetLugaresQueryDto): Promise<GetLugaresResponseDto> {
    return this.getLugaresUseCase.execute(query);
  }

  /**
   * 🔍 Buscar lugar por ID
   */
  @Get(':id')
  @LugaresSwaggerDocs.getLugarById.operation
  @LugaresSwaggerDocs.getLugarById.params.id
  @LugaresSwaggerDocs.getLugarById.responses.success
  @LugaresSwaggerDocs.getLugarById.responses.notFound
  @LugaresSwaggerDocs.createLugar.responses.unauthorized
  async getLugarById(@Param('id', ParseUUIDPipe) id: string) {
    return this.getLugarByIdUseCase.execute(id);
  }

  /**
   * 🔄 Actualizar lugar existente
   */
  @Put(':id')
  @LugaresSwaggerDocs.updateLugar.operation
  @LugaresSwaggerDocs.getLugarById.params.id
  @LugaresSwaggerDocs.updateLugar.responses.success
  @LugaresSwaggerDocs.getLugarById.responses.notFound
  @LugaresSwaggerDocs.createLugar.responses.badRequest
  @LugaresSwaggerDocs.createLugar.responses.unauthorized
  async updateLugar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateLugarDto: UpdateLugarDto,
  ) {
    return this.updateLugarUseCase.execute({ 
      lugarId: id, 
      ...updateLugarDto 
    });
  }

  /**
   * 🗑️ Eliminar lugar
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @LugaresSwaggerDocs.deleteLugar.operation
  @LugaresSwaggerDocs.getLugarById.params.id
  @LugaresSwaggerDocs.deleteLugar.responses.success
  @LugaresSwaggerDocs.getLugarById.responses.notFound
  @LugaresSwaggerDocs.deleteLugar.responses.conflict
  @LugaresSwaggerDocs.createLugar.responses.unauthorized
  async deleteLugar(@Param('id', ParseUUIDPipe) id: string) {
    return this.deleteLugarUseCase.execute(id);
  }
}
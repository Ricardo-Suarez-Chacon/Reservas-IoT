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

import {
  CreateEspacioUseCase,
  GetEspaciosUseCase,
  GetEspacioByIdUseCase,
  UpdateEspacioUseCase,
  DeleteEspacioUseCase,
} from '../../application/use-cases';

import { CreateEspacioDto, UpdateEspacioDto } from '../dtos/booking.dto';
import { GetEspaciosQueryDto } from '../../application/dto/get-espacios-query.dto';
import { GetEspaciosResponseDto } from '../../application/dto/get-espacios-response.dto';
import { Espacio } from '../../domain/entities/espacio.entity';

@ApiTags('espacios')
@ApiSecurity('X-API-KEY')
@Controller('booking/espacios')
export class EspaciosCleanController {
  constructor(
    private readonly createEspacioUseCase: CreateEspacioUseCase,
    private readonly getEspaciosUseCase: GetEspaciosUseCase,
    private readonly getEspacioByIdUseCase: GetEspacioByIdUseCase,
    private readonly updateEspacioUseCase: UpdateEspacioUseCase,
    private readonly deleteEspacioUseCase: DeleteEspacioUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createEspacio(@Body() createEspacioDto: CreateEspacioDto): Promise<Espacio> {
    return this.createEspacioUseCase.execute(createEspacioDto);
  }

  @Get()
  async getEspacios(@Query() query: GetEspaciosQueryDto): Promise<GetEspaciosResponseDto> {
    return this.getEspaciosUseCase.execute(query);
  }

  @Get(':id')
  async getEspacioById(@Param('id', ParseUUIDPipe) id: string): Promise<Espacio> {
    return this.getEspacioByIdUseCase.execute(id);
  }

  @Put(':id')
  async updateEspacio(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateEspacioDto: UpdateEspacioDto,
  ): Promise<Espacio> {
    return this.updateEspacioUseCase.execute({
      espacioId: id,
      ...updateEspacioDto
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteEspacio(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.deleteEspacioUseCase.execute(id);
  }
}

import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { Espacio } from '../../domain/entities/espacio.entity';

export interface CreateEspacioCommand {
  nombre: string;
  descripcion?: string;
  lugarId: string;
}

/**
 * Caso de uso para crear un nuevo espacio
 */
@Injectable()
export class CreateEspacioUseCase {
  constructor(
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(command: CreateEspacioCommand): Promise<Espacio> {
    // 1. Validar que el lugar existe
    const lugar = await this.lugarRepository.findOne(command.lugarId);
    if (!lugar) {
      throw new NotFoundException(
        `Lugar con ID ${command.lugarId} no encontrado`,
      );
    }

    // 2. Crear el espacio
    return await this.espacioRepository.create(command);
  }
}

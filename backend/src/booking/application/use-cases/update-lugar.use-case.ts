import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { Lugar } from '../../domain/entities/lugar.entity';

export interface UpdateLugarCommand {
  lugarId: string;
  nombre?: string;
  descripcion?: string;
}

/**
 * Caso de uso para actualizar un lugar
 */
@Injectable()
export class UpdateLugarUseCase {
  constructor(
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(command: UpdateLugarCommand): Promise<Lugar> {
    const { lugarId, ...updateData } = command;

    // Verificar que el lugar existe
    const lugar = await this.lugarRepository.findOne(lugarId);
    if (!lugar) {
      throw new NotFoundException(`Lugar con ID ${lugarId} no encontrado`);
    }

    return await this.lugarRepository.update(lugarId, updateData);
  }
}

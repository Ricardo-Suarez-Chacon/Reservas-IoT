import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { Lugar } from '../../domain/entities/lugar.entity';

/**
 * Caso de uso para obtener un lugar por ID
 */
@Injectable()
export class GetLugarByIdUseCase {
  constructor(
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(lugarId: string): Promise<Lugar> {
    const lugar = await this.lugarRepository.findOne(lugarId);

    if (!lugar) {
      throw new NotFoundException(`Lugar con ID ${lugarId} no encontrado`);
    }

    return lugar;
  }
}

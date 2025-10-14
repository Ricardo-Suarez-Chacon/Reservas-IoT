import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';

/**
 * Caso de uso para eliminar un lugar
 */
@Injectable()
export class DeleteLugarUseCase {
  constructor(
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(lugarId: string): Promise<void> {
    // Verificar que el lugar existe
    const lugar = await this.lugarRepository.findOne(lugarId);
    if (!lugar) {
      throw new NotFoundException(`Lugar con ID ${lugarId} no encontrado`);
    }

    await this.lugarRepository.remove(lugarId);
  }
}

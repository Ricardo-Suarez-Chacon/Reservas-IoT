import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';

/**
 * Caso de uso para eliminar un espacio
 */
@Injectable()
export class DeleteEspacioUseCase {
  constructor(
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
  ) {}

  async execute(espacioId: string): Promise<void> {
    // Verificar que el espacio existe
    const espacio = await this.espacioRepository.findOne(espacioId);
    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    await this.espacioRepository.remove(espacioId);
  }
}

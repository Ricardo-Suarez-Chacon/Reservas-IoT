import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import { Espacio } from '../../domain/entities/espacio.entity';

/**
 * Caso de uso para obtener un espacio por ID
 */
@Injectable()
export class GetEspacioByIdUseCase {
  constructor(
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
  ) {}

  async execute(espacioId: string): Promise<Espacio> {
    const espacio = await this.espacioRepository.findOne(espacioId);

    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    return espacio;
  }
}

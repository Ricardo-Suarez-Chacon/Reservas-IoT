import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { Espacio } from '../../domain/entities/espacio.entity';

export interface UpdateEspacioCommand {
  espacioId: string;
  nombre?: string;
  descripcion?: string;
  lugarId?: string;
}

/**
 * Caso de uso para actualizar un espacio
 */
@Injectable()
export class UpdateEspacioUseCase {
  constructor(
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(command: UpdateEspacioCommand): Promise<Espacio> {
    const { espacioId, lugarId, ...updateData } = command;

    // 1. Verificar que el espacio existe
    const espacio = await this.espacioRepository.findOne(espacioId);
    if (!espacio) {
      throw new NotFoundException(`Espacio con ID ${espacioId} no encontrado`);
    }

    // 2. Si se cambia el lugar, verificar que el nuevo lugar existe
    if (lugarId && lugarId !== espacio.lugarId) {
      const lugar = await this.lugarRepository.findOne(lugarId);
      if (!lugar) {
        throw new NotFoundException(`Lugar con ID ${lugarId} no encontrado`);
      }
    }

    // 3. Actualizar el espacio
    const updatePayload = lugarId ? { ...updateData, lugarId } : updateData;
    return await this.espacioRepository.update(espacioId, updatePayload);
  }
}

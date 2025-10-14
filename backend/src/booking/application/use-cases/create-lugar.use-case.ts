import { Injectable, Inject } from '@nestjs/common';
import type { ILugarRepository } from '../../domain/repositories/lugar.repository.interface';
import { LUGAR_REPOSITORY_TOKEN } from '../../domain/repositories/lugar.repository.interface';
import { Lugar } from '../../domain/entities/lugar.entity';

export interface CreateLugarCommand {
  nombre: string;
  descripcion?: string;
}

/**
 * Caso de uso para crear un nuevo lugar
 */
@Injectable()
export class CreateLugarUseCase {
  constructor(
    @Inject(LUGAR_REPOSITORY_TOKEN)
    private readonly lugarRepository: ILugarRepository,
  ) {}

  async execute(command: CreateLugarCommand): Promise<Lugar> {
    return await this.lugarRepository.create(command);
  }
}

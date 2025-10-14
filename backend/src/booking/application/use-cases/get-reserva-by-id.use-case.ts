import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IReservaRepository } from '../../domain/repositories/reserva.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from '../../domain/repositories/reserva.repository.interface';
import { Reserva } from '../../domain/entities/reserva.entity';

/**
 * Caso de uso para obtener una reserva por ID
 */
@Injectable()
export class GetReservaByIdUseCase {
  constructor(
    @Inject(RESERVA_REPOSITORY_TOKEN)
    private readonly reservaRepository: IReservaRepository,
  ) {}

  async execute(reservaId: string): Promise<Reserva> {
    const reserva = await this.reservaRepository.findOne(reservaId);

    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${reservaId} no encontrada`);
    }

    return reserva;
  }
}

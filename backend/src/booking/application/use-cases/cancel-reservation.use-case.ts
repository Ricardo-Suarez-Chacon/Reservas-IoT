import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import type { IReservaRepository } from '../../domain/repositories/reserva.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from '../../domain/repositories/reserva.repository.interface';

/**
 * Caso de uso para cancelar/eliminar una reserva
 */
@Injectable()
export class CancelReservationUseCase {
  constructor(
    @Inject(RESERVA_REPOSITORY_TOKEN)
    private readonly reservaRepository: IReservaRepository,
  ) {}

  async execute(reservaId: string): Promise<void> {
    // Verificar que la reserva existe
    const reserva = await this.reservaRepository.findOne(reservaId);
    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${reservaId} no encontrada`);
    }

    await this.reservaRepository.remove(reservaId);
  }
}

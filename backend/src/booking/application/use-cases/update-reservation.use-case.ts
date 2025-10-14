import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ReservationDomainService } from '../../domain/services/reservation-domain.service';
import type { IReservaRepository } from '../../domain/repositories/reserva.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from '../../domain/repositories/reserva.repository.interface';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import { Reserva } from '../../domain/entities/reserva.entity';

export interface UpdateReservationCommand {
  reservaId: string;
  espacioId?: string;
  emailCliente?: string;
  fechaInicio?: Date;
  fechaFin?: Date;
  notas?: string;
}

/**
 * Caso de uso para actualizar una reserva
 */
@Injectable()
export class UpdateReservationUseCase {
  constructor(
    @Inject(RESERVA_REPOSITORY_TOKEN)
    private readonly reservaRepository: IReservaRepository,
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    private readonly reservationDomainService: ReservationDomainService,
  ) {}

  async execute(command: UpdateReservationCommand): Promise<Reserva> {
    const { reservaId, espacioId, fechaInicio, fechaFin, notas, ...updateData } =
      command;

    // 1. Verificar que la reserva existe
    const reserva = await this.reservaRepository.findOne(reservaId);
    if (!reserva) {
      throw new NotFoundException(`Reserva con ID ${reservaId} no encontrada`);
    }

    // 2. Si se cambia el espacio, verificar que existe
    if (espacioId && espacioId !== reserva.espacioId) {
      const espacio = await this.espacioRepository.findOne(espacioId);
      if (!espacio) {
        throw new NotFoundException(
          `Espacio con ID ${espacioId} no encontrado`,
        );
      }
    }

    // 3. Si se cambian fechas, validar y verificar conflictos
    if (fechaInicio || fechaFin) {
      const newFechaInicio = fechaInicio || reserva.fechaInicio;
      const newFechaFin = fechaFin || reserva.fechaFin;
      const targetEspacioId = espacioId || reserva.espacioId;

      // Validar duración
      if (
        !this.reservationDomainService.isValidDuration(
          newFechaInicio,
          newFechaFin,
        )
      ) {
        throw new BadRequestException('Duración de reserva inválida');
      }

      // Verificar conflictos (excluyendo la reserva actual)
      const conflictingReservations =
        await this.reservaRepository.findConflictingReservations(
          targetEspacioId,
          newFechaInicio,
          newFechaFin,
          reservaId,
        );

      if (
        this.reservationDomainService.hasTimeConflict(
          { fechaInicio: newFechaInicio, fechaFin: newFechaFin },
          conflictingReservations,
        )
      ) {
        throw new BadRequestException(
          'El espacio ya está reservado en ese horario',
        );
      }

      // Verificar límite semanal si cambia el cliente o las fechas
      if (command.emailCliente || fechaInicio) {
        const emailCliente = command.emailCliente || reserva.emailCliente;
        const startOfWeek = new Date(newFechaInicio);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 7);

        const weeklyReservationsResult =
          await this.reservaRepository.findByDateRange(startOfWeek, endOfWeek);
        const userWeeklyCount =
          this.reservationDomainService.countWeeklyReservations(
            weeklyReservationsResult.reservas,
            emailCliente,
            newFechaInicio,
          );

        if (this.reservationDomainService.exceedsWeeklyLimit(userWeeklyCount)) {
          throw new BadRequestException(
            'Límite de 3 reservas por semana excedido',
          );
        }
      }
    }

    // 4. Actualizar la reserva
    const updatePayload = {
      ...updateData,
      ...(espacioId && { espacioId }),
      ...(fechaInicio && { fechaInicio }),
      ...(fechaFin && { fechaFin }),
      ...(notas !== undefined && { notas }),
    };

    return await this.reservaRepository.update(reservaId, updatePayload);
  }
}

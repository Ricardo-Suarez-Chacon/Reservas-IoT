import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import type { IReservaRepository } from '../../domain/repositories/reserva.repository.interface';
import type { IEspacioRepository } from '../../domain/repositories/espacio.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from '../../domain/repositories/reserva.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from '../../domain/repositories/espacio.repository.interface';
import { ReservationDomainService } from '../../domain/services/reservation-domain.service';
import { Reserva } from '../../domain/entities/reserva.entity';

export interface CreateReservationCommand {
  espacioId: string;
  emailCliente: string;
  fechaInicio: Date;
  fechaFin: Date;
  notas?: string;
}

/**
 * Caso de uso: Crear una nueva reserva
 * Contiene la lógica de aplicación para coordinar el dominio
 */
@Injectable()
export class CreateReservationUseCase {
  constructor(
    @Inject(RESERVA_REPOSITORY_TOKEN)
    private readonly reservaRepository: IReservaRepository,
    @Inject(ESPACIO_REPOSITORY_TOKEN)
    private readonly espacioRepository: IEspacioRepository,
    private readonly reservationDomainService: ReservationDomainService,
  ) {}

  async execute(command: CreateReservationCommand): Promise<Reserva> {
    // 1. Validar que el espacio existe
    const espacio = await this.espacioRepository.findOne(command.espacioId);
    if (!espacio) {
      throw new NotFoundException('Espacio no encontrado');
    }

    // 2. Validaciones de dominio
    const durationValidation = this.reservationDomainService.isValidDuration(
      command.fechaInicio,
      command.fechaFin,
    );
    if (!durationValidation.valid) {
      throw new BadRequestException(durationValidation.reason);
    }

    const businessHoursValidation =
      this.reservationDomainService.isWithinBusinessHours(
        command.fechaInicio,
        command.fechaFin,
      );
    if (!businessHoursValidation.valid) {
      throw new BadRequestException(businessHoursValidation.reason);
    }

    // 3. Verificar conflictos de horario
    const conflictingReservations =
      await this.reservaRepository.findConflictingReservations(
        command.espacioId,
        command.fechaInicio,
        command.fechaFin,
      );

    if (
      this.reservationDomainService.hasTimeConflict(
        command,
        conflictingReservations,
      )
    ) {
      throw new BadRequestException(
        'El espacio ya está reservado en ese horario',
      );
    }

    // 4. Verificar límite semanal
    const startOfWeek = this.reservationDomainService.getStartOfWeek(command.fechaInicio);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    const weeklyReservationsResult =
      await this.reservaRepository.findByDateRange(startOfWeek, endOfWeek, { 
        page: 1, 
        pageSize: 100 // Obtener suficientes reservas para verificar límite
      });
    const userWeeklyCount =
      this.reservationDomainService.countWeeklyReservations(
        weeklyReservationsResult.reservas,
        command.emailCliente,
        command.fechaInicio,
      );

    if (this.reservationDomainService.exceedsWeeklyLimit(userWeeklyCount)) {
      throw new BadRequestException('Límite de 3 reservas por semana excedido');
    }

    // 5. Crear la reserva
    return await this.reservaRepository.create({
      espacioId: command.espacioId,
      emailCliente: command.emailCliente,
      fechaInicio: command.fechaInicio,
      fechaFin: command.fechaFin,
      notas: command.notas,
    });
  }
}

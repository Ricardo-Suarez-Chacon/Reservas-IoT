import { Injectable } from '@nestjs/common';
import { Reserva } from '../entities/reserva.entity';

/**
 * Servicio de dominio para validaciones complejas de reservas
 * Contiene lógica de negocio pura sin dependencias externas
 */
@Injectable()
export class ReservationDomainService {
  /**
   * Valida si una nueva reserva entra en conflicto con reservas existentes
   */
  hasTimeConflict(
    newReservation: Partial<Reserva>,
    existingReservations: Reserva[],
  ): boolean {
    const newStart = new Date(newReservation.fechaInicio!);
    const newEnd = new Date(newReservation.fechaFin!);

    return existingReservations.some((existing) => {
      const existingStart = new Date(existing.fechaInicio);
      const existingEnd = new Date(existing.fechaFin);

      // Verificar solapamiento de horarios
      return newStart < existingEnd && newEnd > existingStart;
    });
  }

  /**
   * Calcula el número de reservas en una semana específica para un usuario
   */
  countWeeklyReservations(
    reservations: Reserva[],
    userEmail: string,
    targetDate: Date,
  ): number {
    const weekStart = this.getStartOfWeek(targetDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    return reservations.filter((reservation) => {
      const reservationDate = new Date(reservation.fechaInicio);
      return (
        reservation.emailCliente === userEmail &&
        reservationDate >= weekStart &&
        reservationDate < weekEnd
      );
    }).length;
  }

  /**
   * Valida si se excede el límite semanal de reservas
   */
  exceedsWeeklyLimit(currentCount: number, limit: number = 3): boolean {
    return currentCount >= limit;
  }

  /**
   * Valida la duración mínima y máxima de una reserva
   */
  isValidDuration(
    startTime: Date,
    endTime: Date,
  ): { valid: boolean; reason?: string } {
    const durationHours =
      (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    if (durationHours < 0.5) {
      return {
        valid: false,
        reason: 'La reserva debe durar al menos 30 minutos',
      };
    }

    if (durationHours > 8) {
      return {
        valid: false,
        reason: 'La reserva no puede durar más de 8 horas',
      };
    }

    return { valid: true };
  }

  /**
   * Valida si la reserva está en horario laboral
   */
  isWithinBusinessHours(
    startTime: Date,
    endTime: Date,
  ): { valid: boolean; reason?: string } {
    const startHour = startTime.getHours();
    const endHour = endTime.getHours();

    if (startHour < 8 || endHour > 18) {
      return {
        valid: false,
        reason: 'Las reservas deben estar entre 8:00 AM y 6:00 PM',
      };
    }

    return { valid: true };
  }

  getStartOfWeek(date: Date): Date {
    const result = new Date(date); // Crear una copia para no mutar el original
    const day = result.getDay(); // 0 = domingo, 1 = lunes, ..., 6 = sábado
    const diff = day === 0 ? -6 : 1 - day; // Si es domingo, retroceder 6 días; sino, ir al lunes anterior
    result.setDate(result.getDate() + diff);
    result.setHours(0, 0, 0, 0); // Inicio del día
    return result;
  }
}

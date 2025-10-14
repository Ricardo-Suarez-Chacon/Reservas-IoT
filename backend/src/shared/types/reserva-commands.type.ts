/**
 * 📅 Tipos para comandos de reservas
 * 
 * Define estructuras para comandos de operaciones de reservas
 */

/**
 * Comando para actualizar reserva
 */
export interface UpdateReservaCommand {
  reservaId: string;
  fechaInicio?: Date;
  fechaFin?: Date;
  usuarioEmail?: string;
  estado?: string;
  notas?: string;
}

/**
 * Comando para crear reserva
 */
export interface CreateReservaCommand {
  espacioId: string;
  fechaInicio: Date;
  fechaFin: Date;
  usuarioEmail: string;
  notas?: string;
}

/**
 * Comando para cancelar reserva
 */
export interface CancelReservaCommand {
  reservaId: string;
  motivoCancelacion?: string;
  canceladoPor: string;
}
/**
 * 📦 Archivo Barril para Use Cases del Módulo Booking
 * 
 * Centraliza todas las exportaciones de casos de uso para 
 * simplificar las importaciones en otros archivos.
 */

// 🏢 Use Cases de Lugares
export { CreateLugarUseCase } from './create-lugar.use-case';
export { GetLugaresUseCase } from './get-lugares.use-case';
export { GetLugarByIdUseCase } from './get-lugar-by-id.use-case';
export { UpdateLugarUseCase } from './update-lugar.use-case';
export { DeleteLugarUseCase } from './delete-lugar.use-case';

// 🏠 Use Cases de Espacios
export { CreateEspacioUseCase } from './create-espacio.use-case';
export { GetEspaciosUseCase } from './get-espacios.use-case';
export { GetEspacioByIdUseCase } from './get-espacio-by-id.use-case';
export { UpdateEspacioUseCase } from './update-espacio.use-case';
export { DeleteEspacioUseCase } from './delete-espacio.use-case';

// 📅 Use Cases de Reservas
export { CreateReservationUseCase } from './create-reservation.use-case';
export { GetReservasUseCase } from './get-reservas.use-case';
export { GetReservaByIdUseCase } from './get-reserva-by-id.use-case';
export { UpdateReservationUseCase } from './update-reservation.use-case';
export { CancelReservationUseCase } from './cancel-reservation.use-case';
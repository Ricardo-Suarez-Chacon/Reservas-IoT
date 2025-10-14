import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// 📦 Barrel imports para entidades de dominio
import { Lugar, Espacio, Reserva } from './domain/entities';

// Domain services
import { ReservationDomainService } from './domain/services/reservation-domain.service';

// Infrastructure repositories
import { TypeOrmLugarRepository } from './infrastructure/repositories/typeorm-lugar.repository';
import { TypeOrmEspacioRepository } from './infrastructure/repositories/typeorm-espacio.repository';
import { TypeOrmReservaRepository } from './infrastructure/repositories/typeorm-reserva.repository';

// Application use cases
import {
  CreateReservationUseCase,
  CreateLugarUseCase,
  GetLugaresUseCase,
  GetLugarByIdUseCase,
  UpdateLugarUseCase,
  DeleteLugarUseCase,
  CreateEspacioUseCase,
  GetEspaciosUseCase,
  GetEspacioByIdUseCase,
  UpdateEspacioUseCase,
  DeleteEspacioUseCase,
  GetReservasUseCase,
  GetReservaByIdUseCase,
  UpdateReservationUseCase,
  CancelReservationUseCase,
} from './application/use-cases';

// Repository tokens
import { LUGAR_REPOSITORY_TOKEN } from './domain/repositories/lugar.repository.interface';
import { ESPACIO_REPOSITORY_TOKEN } from './domain/repositories/espacio.repository.interface';
import { RESERVA_REPOSITORY_TOKEN } from './domain/repositories/reserva.repository.interface';

// Hexagonal Architecture Controllers
import { LugaresHexController } from './interfaces/controllers/lugares-hex.controller';
import { EspaciosCleanController } from './interfaces/controllers/espacios-hex.controller';
import { ReservasCleanController } from './interfaces/controllers/reservas-hex.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Lugar, Espacio, Reserva])],
  providers: [
    // Domain services
    ReservationDomainService,

    // Infrastructure repositories bound to domain interfaces
    {
      provide: LUGAR_REPOSITORY_TOKEN,
      useClass: TypeOrmLugarRepository,
    },
    {
      provide: ESPACIO_REPOSITORY_TOKEN,
      useClass: TypeOrmEspacioRepository,
    },
    {
      provide: RESERVA_REPOSITORY_TOKEN,
      useClass: TypeOrmReservaRepository,
    },

    // Application use cases
    CreateReservationUseCase,
    CreateLugarUseCase,
    GetLugaresUseCase,
    GetLugarByIdUseCase,
    UpdateLugarUseCase,
    DeleteLugarUseCase,
    CreateEspacioUseCase,
    GetEspaciosUseCase,
    GetEspacioByIdUseCase,
    UpdateEspacioUseCase,
    DeleteEspacioUseCase,
    GetReservasUseCase,
    GetReservaByIdUseCase,
    UpdateReservationUseCase,
    CancelReservationUseCase,
  ],
  controllers: [
    // Hexagonal Architecture Controllers
    LugaresHexController,
    EspaciosCleanController,
    ReservasCleanController,
  ],
  exports: [
    // Export use cases for external modules
    CreateReservationUseCase,
    CreateLugarUseCase,
    GetLugaresUseCase,
    GetLugarByIdUseCase,
    UpdateLugarUseCase,
    DeleteLugarUseCase,
    CreateEspacioUseCase,
    GetEspaciosUseCase,
    GetEspacioByIdUseCase,
    UpdateEspacioUseCase,
    DeleteEspacioUseCase,
    GetReservasUseCase,
    GetReservaByIdUseCase,
    UpdateReservationUseCase,
    CancelReservationUseCase,

    // Export repository tokens for potential external use
    LUGAR_REPOSITORY_TOKEN,
    ESPACIO_REPOSITORY_TOKEN,
    RESERVA_REPOSITORY_TOKEN,

    // Export domain services
    ReservationDomainService,

    // Export TypeORM for external use
    TypeOrmModule,
  ],
})
export class BookingModule {}

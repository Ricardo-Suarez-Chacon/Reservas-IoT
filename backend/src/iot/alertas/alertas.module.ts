import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alerta } from '../domain/entities/alerta.entity';
import { TelemetryAggregations } from '../domain/entities/telemetry-aggregation.entity';
import { BookingModule } from '../../booking/booking.module';
import { AlertasService } from './alertas.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alerta, TelemetryAggregations]),
    BookingModule, // Para EspaciosService y ReservasService
  ],
  providers: [AlertasService],
  exports: [AlertasService, TypeOrmModule],
})
export class AlertasModule {}

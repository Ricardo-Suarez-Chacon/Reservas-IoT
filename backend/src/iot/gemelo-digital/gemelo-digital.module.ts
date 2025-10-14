import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeviceDesired } from '../domain/entities/device-desired.entity';
import { DeviceReported } from '../domain/entities/device-reported.entity';
import { TelemetryAggregations } from '../domain/entities/telemetry-aggregation.entity';
import { BookingModule } from '../../booking/booking.module';
import { GemeloDigitalService } from './gemelo-digital.service';
import { GemeloDigitalController } from './gemelo-digital.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([DeviceDesired, DeviceReported, TelemetryAggregations]),
    BookingModule,
  ],
  controllers: [GemeloDigitalController],
  providers: [GemeloDigitalService],
  exports: [GemeloDigitalService, TypeOrmModule],
})
export class GemeloDigitalModule {}

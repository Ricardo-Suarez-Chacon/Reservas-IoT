import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

// Controladores y servicios principales
import { AppController } from './app.controller';
import { AppService } from './app.service';

// Nuevos módulos consolidados
import { BookingModule } from './booking/booking.module';
import { IotModule } from './iot/iot.module';
import { MonitoringModule } from './shared/monitoring/monitoring.module';
import { SimulatorModule } from './simulator/simulator.module';

// Módulos de infraestructura
import { AuthModule } from './shared/infrastructure/auth/auth.module';
import { MessagingModule } from './shared/infrastructure/messaging/messaging.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.POSTGRES_HOST, // 'db'
      port: parseInt(process.env.POSTGRES_PORT ?? '5432', 10),
      username: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DATABASE,

      entities: [__dirname + '/**/*.entity{.ts,.js}'],

      synchronize: process.env.NODE_ENV !== 'production',

      logging: true,
    }),

    // Infraestructura (Global)
    MessagingModule,
    AuthModule,

    // Módulos de dominio
    BookingModule,
    IotModule,
    MonitoringModule,
    SimulatorModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

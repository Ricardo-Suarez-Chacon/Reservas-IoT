import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

// Controladores y servicios principales
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';

// Nuevos módulos consolidados
import { BookingModule } from '../src/booking/booking.module';
import { IotModule } from '../src/iot/iot.module';
import { MonitoringModule } from '../src/shared/monitoring/monitoring.module';

// Módulos de infraestructura
import { AuthModule } from '../src/shared/infrastructure/auth/auth.module';
import { MessagingModule } from '../src/shared/infrastructure/messaging/messaging.module';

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

      entities: [__dirname + '/../**/*.entity{.ts,.js}'],

      synchronize: process.env.NODE_ENV !== 'production',

      // Desactivar logs para tests E2E
      logging: false,
    }),

    // Infraestructura (Global)
    MessagingModule,
    AuthModule,

    // Módulos de dominio
    BookingModule,
    IotModule,
    MonitoringModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppTestModule {}
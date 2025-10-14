import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// 📦 Barrel imports para entidades de dominio
import { 
  DeviceDesired, 
  DeviceReported, 
  Alerta, 
  TelemetryAggregations 
} from './domain/entities';

// 📦 Barrel imports para casos de uso de aplicación
import { 
  ProcessTelemetryUseCase,
  UpdateDeviceStateUseCase,
  UpdateDeviceConfigurationUseCase
} from './application/use-cases';

// Domain services
import { AlertaDomainService } from './domain/services/alerta-domain.service';
import { DeviceDomainService } from './domain/services/device-domain.service';

// Infrastructure repositories
import { TypeOrmAlertaRepository } from './infrastructure/repositories/typeorm-alerta.repository';
import { TypeOrmDeviceReportedRepository } from './infrastructure/repositories/typeorm-device-reported.repository';
import { TypeOrmDeviceDesiredRepository } from './infrastructure/repositories/typeorm-device-desired.repository';
import { TypeOrmTelemetryAggregationRepository } from './infrastructure/repositories/typeorm-telemetry-aggregation.repository';

// Repository tokens
import { ALERTA_REPOSITORY_TOKEN } from './domain/repositories/alerta.repository.interface';
import { DEVICE_REPORTED_REPOSITORY_TOKEN } from './domain/repositories/device-reported.repository.interface';
import { DEVICE_DESIRED_REPOSITORY_TOKEN } from './domain/repositories/device-desired.repository.interface';
import { TELEMETRY_AGGREGATION_REPOSITORY_TOKEN } from './domain/repositories/telemetry-aggregation.repository.interface';

// Legacy services (maintain during transition)
import { GemeloDigitalService } from './gemelo-digital/gemelo-digital.service';
import { AlertasService } from './alertas/alertas.service';

// Legacy controllers
import { GemeloDigitalController } from './gemelo-digital/gemelo-digital.controller';

// Hexagonal Architecture Controllers
import { DevicesHexController } from './interfaces/controllers/devices-hex.controller';

// REST API Controllers
import { AlertasController } from './interfaces/controllers/alertas.controller';
import { TelemetryController } from './interfaces/controllers/telemetry.controller';
import { DashboardController } from './interfaces/controllers/dashboard.controller';

// Infrastructure - messaging initialization
import { IotMessageBrokerInitService } from './infrastructure/messaging/iot-message-broker-init.service';
import { MqttNotificationService } from './infrastructure/messaging/mqtt-notification.service';

// WebSocket Gateway
import { IotRealtimeGateway } from './interfaces/websockets/iot-realtime.gateway';

// External dependencies
import { BookingModule } from '../booking/booking.module';
import { MessagingModule } from '../shared/infrastructure/messaging/messaging.module';

// Interface tokens for messaging
import {
  IOT_REPORTED_HANDLER_TOKEN,
  IOT_TELEMETRY_HANDLER_TOKEN,
} from '../shared/interfaces';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DeviceDesired,
      DeviceReported,
      Alerta,
      TelemetryAggregations,
    ]),
    BookingModule, // Para repositorios de booking
    forwardRef(() => MessagingModule), // Para IMessageBroker
  ],
  controllers: [
    // Hexagonal Architecture Controllers
    DevicesHexController,

    // REST API Controllers for Frontend
    AlertasController,
    TelemetryController, 
    DashboardController,

    // Legacy Controllers (maintain for backward compatibility)
    GemeloDigitalController,
  ],
  providers: [
    // Domain services
    AlertaDomainService,
    DeviceDomainService,

    // Infrastructure repositories bound to domain interfaces
    {
      provide: ALERTA_REPOSITORY_TOKEN,
      useClass: TypeOrmAlertaRepository,
    },
    {
      provide: DEVICE_REPORTED_REPOSITORY_TOKEN,
      useClass: TypeOrmDeviceReportedRepository,
    },
    {
      provide: DEVICE_DESIRED_REPOSITORY_TOKEN,
      useClass: TypeOrmDeviceDesiredRepository,
    },
    {
      provide: TELEMETRY_AGGREGATION_REPOSITORY_TOKEN,
      useClass: TypeOrmTelemetryAggregationRepository,
    },

    // Application use cases
    ProcessTelemetryUseCase,
    UpdateDeviceStateUseCase,
    UpdateDeviceConfigurationUseCase,

    // Legacy services (maintain for gradual migration)
    GemeloDigitalService,
    AlertasService,

    // MQTT Notification Service
    MqttNotificationService,

    // Message broker initialization
    IotMessageBrokerInitService,

    // WebSocket Gateways
    IotRealtimeGateway,

    // Providers para inyección por token (mantener compatibilidad)
    {
      provide: IOT_REPORTED_HANDLER_TOKEN,
      useExisting: GemeloDigitalService,
    },
    {
      provide: IOT_TELEMETRY_HANDLER_TOKEN,
      useExisting: AlertasService,
    },
  ],
  exports: [
    // Export use cases for external modules
    ProcessTelemetryUseCase,
    UpdateDeviceStateUseCase,
    UpdateDeviceConfigurationUseCase,

    // Export repository tokens for potential external use
    ALERTA_REPOSITORY_TOKEN,
    DEVICE_REPORTED_REPOSITORY_TOKEN,
    DEVICE_DESIRED_REPOSITORY_TOKEN,
    TELEMETRY_AGGREGATION_REPOSITORY_TOKEN,

    // Export domain services
    AlertaDomainService,
    DeviceDomainService,

    // Legacy exports (maintain for backward compatibility)
    GemeloDigitalService,
    AlertasService,
    TypeOrmModule,
    IOT_REPORTED_HANDLER_TOKEN,
    IOT_TELEMETRY_HANDLER_TOKEN,
  ],
})
export class IotModule {}

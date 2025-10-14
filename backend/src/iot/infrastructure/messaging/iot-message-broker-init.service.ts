import { Injectable, OnModuleInit } from '@nestjs/common';
import { MqttMessageBroker } from '../../../shared/infrastructure/messaging/mqtt-message-broker.service';
import { GemeloDigitalService } from '../../gemelo-digital/gemelo-digital.service';
import { AlertasService } from '../../alertas/alertas.service';

@Injectable()
export class IotMessageBrokerInitService implements OnModuleInit {
  constructor(
    private readonly mqttMessageBroker: MqttMessageBroker,
    private readonly gemeloDigitalService: GemeloDigitalService,
    private readonly alertasService: AlertasService,
  ) {}

  onModuleInit() {
    // Registrar handlers en el message broker
    this.mqttMessageBroker.registerReportedHandler(this.gemeloDigitalService);
    this.mqttMessageBroker.registerTelemetryHandler(this.alertasService);
  }
}
import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MqttMessageBroker } from './mqtt-message-broker.service';
import { MESSAGE_BROKER_TOKEN } from '../../interfaces/message-broker.interface';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: MESSAGE_BROKER_TOKEN,
      useClass: MqttMessageBroker,
    },
    MqttMessageBroker, // También como clase directa para casos especiales
  ],
  exports: [MESSAGE_BROKER_TOKEN, MqttMessageBroker],
})
export class MessagingModule {}

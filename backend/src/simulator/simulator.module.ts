import { Module, OnModuleInit } from '@nestjs/common';
import { SimulatorService } from './simulator.service';
import { SimulatorController } from './simulator.controller';

@Module({
  providers: [SimulatorService],
  controllers: [SimulatorController],
  exports: [SimulatorService]
})
export class SimulatorModule implements OnModuleInit {
  constructor(private readonly simulatorService: SimulatorService) {}

  async onModuleInit() {
    // Limpiar simuladores huérfanos al iniciar el módulo
    await this.simulatorService.cleanupOrphanedSimulators();
  }
}
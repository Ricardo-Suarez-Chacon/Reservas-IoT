import { Injectable, Logger } from '@nestjs/common';
import Docker from 'dockerode';

export interface SimulatorInfo {
  id: string;
  containerId: string;
  lugarId: string;
  espacioId: string;
  status: 'creating' | 'running' | 'stopped' | 'error';
  startedAt?: Date;
  error?: string;
}

export interface CreateSimulatorDto {
  lugarId: string;
  espacioId: string;
}

@Injectable()
export class SimulatorService {
  private readonly logger = new Logger(SimulatorService.name);
  private docker: Docker;
  private simulators = new Map<string, SimulatorInfo>();

  constructor() {
    this.docker = new Docker();
  }

  async createSimulator(dto: CreateSimulatorDto): Promise<SimulatorInfo> {
    const { lugarId, espacioId } = dto;
    const simulatorId = `simulator-${lugarId}-${espacioId}-${Date.now()}`;
    
    this.logger.log(`Creating simulator: ${simulatorId}`);

    try {
      // Verificar que la imagen existe
      await this.ensureSimulatorImage();

      // Crear el contenedor con el simulador real que escucha comandos desired
      const container = await this.docker.createContainer({
        Image: 'iot-simulator-real:latest',
        name: simulatorId,
        Cmd: ['node', 'index.js', '--site-id', lugarId, '--office-id', espacioId],
        Env: [
          `SITE_ID=${lugarId}`,
          `OFFICE_ID=${espacioId}`,
          `MQTT_URL=mqtt://mqtt-broker:1883`,
          `INTERVAL_SEC=10`,
          `BASE_TEMP_C=23`,
          `BASE_HUMIDITY_PCT=48`,
          `BASE_CO2_PPM=800`,
          `BASE_OCCUPANCY=3`,
          `BASE_POWER_W=120`
        ],
        HostConfig: {
          NetworkMode: 'reservas-iot_default', // Red del docker-compose
          AutoRemove: false, // No auto-remover para poder monitorear
          RestartPolicy: {
            Name: 'unless-stopped'
          }
          // Ya no necesitamos Binds porque la imagen incluye el código
        },
        Labels: {
          'app': 'iot-simulator',
          'lugar': lugarId,
          'espacio': espacioId,
          'managed-by': 'reservas-backend'
        }
      });

      // Iniciar el contenedor
      await container.start();

      const simulatorInfo: SimulatorInfo = {
        id: simulatorId,
        containerId: container.id,
        lugarId,
        espacioId,
        status: 'running',
        startedAt: new Date()
      };

      this.simulators.set(simulatorId, simulatorInfo);
      
      this.logger.log(`Simulator started successfully: ${simulatorId}`);
      return simulatorInfo;

    } catch (error) {
      this.logger.error(`Failed to create simulator: ${error.message}`);
      
      const errorInfo: SimulatorInfo = {
        id: simulatorId,
        containerId: '',
        lugarId,
        espacioId,
        status: 'error',
        error: error.message
      };

      this.simulators.set(simulatorId, errorInfo);
      return errorInfo;
    }
  }

  async stopSimulator(simulatorId: string): Promise<boolean> {
    this.logger.log(`Stopping simulator: ${simulatorId}`);

    const simulatorInfo = this.simulators.get(simulatorId);
    if (!simulatorInfo) {
      throw new Error(`Simulator ${simulatorId} not found`);
    }

    try {
      const container = this.docker.getContainer(simulatorInfo.containerId);
      
      // Solo detener el contenedor, NO removerlo
      await container.stop({ t: 10 }); // 10 segundos timeout

      // Actualizar estado a 'stopped' pero mantener en el mapa
      simulatorInfo.status = 'stopped';
      this.simulators.set(simulatorId, simulatorInfo);

      this.logger.log(`Simulator stopped successfully: ${simulatorId}`);
      return true;

    } catch (error) {
      this.logger.error(`Failed to stop simulator ${simulatorId}: ${error.message}`);
      
      // Si es un error 404 (contenedor no existe), marcar como stopped
      if (error.statusCode === 404 || error.message.includes('No such container')) {
        this.logger.log(`Container not found, marking simulator as stopped: ${simulatorId}`);
        simulatorInfo.status = 'stopped';
        this.simulators.set(simulatorId, simulatorInfo);
        return true;
      }

      // Para otros errores, marcar como error pero mantener referencia
      simulatorInfo.status = 'error';
      simulatorInfo.error = error.message;
      this.simulators.set(simulatorId, simulatorInfo);
      
      throw error;
    }
  }

  async deleteSimulator(simulatorId: string): Promise<boolean> {
    this.logger.log(`Deleting simulator: ${simulatorId}`);

    const simulatorInfo = this.simulators.get(simulatorId);
    if (!simulatorInfo) {
      throw new Error(`Simulator ${simulatorId} not found`);
    }

    try {
      // Si el simulador está detenido, solo eliminarlo del mapa
      if (simulatorInfo.status === 'stopped') {
        this.logger.log(`Simulator is already stopped, removing from memory: ${simulatorId}`);
        this.simulators.delete(simulatorId);
        return true;
      }

      // Si está ejecutándose, detener y remover el contenedor
      const container = this.docker.getContainer(simulatorInfo.containerId);
      
      try {
        await container.stop({ t: 10 });
        await container.remove();
      } catch (containerError) {
        // Si el contenedor no existe, no es un problema
        if (containerError.statusCode === 404 || containerError.message.includes('No such container')) {
          this.logger.log(`Container not found during deletion: ${simulatorId}`);
        } else {
          this.logger.warn(`Error stopping container during deletion: ${containerError.message}`);
        }
      }

      // Eliminar del mapa interno siempre
      this.simulators.delete(simulatorId);

      this.logger.log(`Simulator deleted successfully: ${simulatorId}`);
      return true;

    } catch (error) {
      this.logger.error(`Failed to delete simulator ${simulatorId}: ${error.message}`);
      
      // Si es un error 404 (contenedor no existe), simplemente eliminarlo del mapa
      if (error.statusCode === 404 || error.message.includes('No such container')) {
        this.logger.log(`Container not found, removing simulator from memory: ${simulatorId}`);
        this.simulators.delete(simulatorId);
        return true;
      }

      throw error;
    }
  }

  async restartSimulator(simulatorId: string): Promise<boolean> {
    this.logger.log(`Restarting simulator: ${simulatorId}`);

    const simulatorInfo = this.simulators.get(simulatorId);
    if (!simulatorInfo) {
      throw new Error(`Simulator ${simulatorId} not found`);
    }

    try {
      const container = this.docker.getContainer(simulatorInfo.containerId);
      
      // Intentar reiniciar el contenedor existente
      await container.start();

      // Actualizar estado
      simulatorInfo.status = 'running';
      this.simulators.set(simulatorId, simulatorInfo);

      this.logger.log(`Simulator restarted successfully: ${simulatorId}`);
      return true;

    } catch (error) {
      this.logger.error(`Failed to restart simulator ${simulatorId}: ${error.message}`);
      
      // Si el contenedor no existe, crear uno nuevo con los mismos datos
      if (error.statusCode === 404 || error.message.includes('No such container')) {
        this.logger.log(`Container not found, creating new container for simulator: ${simulatorId}`);
        
        try {
          // Crear un nuevo contenedor con los mismos datos
          const container = await this.docker.createContainer({
            Image: 'eclipse-mosquitto:2.0.15',
            name: simulatorId,
            Cmd: [
              'sh', '-c', 
              `while true; do
                TEMP=$((RANDOM % 10 + 20))
                HUMIDITY=$((RANDOM % 21 + 40))
                CO2=$((RANDOM % 301 + 700))
                OCCUPANCY=$((RANDOM % 5))
                POWER=$((RANDOM % 101 + 50))
                TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
                
                mosquitto_pub -h mqtt-broker -p 1883 -t "sites/$SITE_ID/offices/$OFFICE_ID/telemetry" -m "{\\"ts\\":\\"$TIMESTAMP\\",\\"temp_c\\":$TEMP,\\"humidity_pct\\":$HUMIDITY,\\"co2_ppm\\":$CO2,\\"occupancy\\":$OCCUPANCY,\\"power_w\\":$POWER}"
                sleep 10
              done`
            ],
            Env: [
              `SITE_ID=${simulatorInfo.lugarId}`,
              `OFFICE_ID=${simulatorInfo.espacioId}`
            ],
            HostConfig: {
              NetworkMode: 'reservas-iot_default',
              AutoRemove: false,
              RestartPolicy: {
                Name: 'unless-stopped'
              }
            },
            Labels: {
              'app': 'iot-simulator',
              'lugar': simulatorInfo.lugarId,
              'espacio': simulatorInfo.espacioId,
              'managed-by': 'reservas-backend'
            }
          });

          // Iniciar el nuevo contenedor
          await container.start();

          // Actualizar la información del contenedor
          simulatorInfo.containerId = container.id;
          simulatorInfo.status = 'running';
          simulatorInfo.startedAt = new Date();
          this.simulators.set(simulatorId, simulatorInfo);

          this.logger.log(`New container created and started for simulator: ${simulatorId}`);
          return true;

        } catch (createError) {
          this.logger.error(`Failed to create new container for simulator ${simulatorId}: ${createError.message}`);
          simulatorInfo.status = 'error';
          simulatorInfo.error = createError.message;
          this.simulators.set(simulatorId, simulatorInfo);
          throw createError;
        }
      }

      // Para otros errores, marcar como error
      simulatorInfo.status = 'error';
      simulatorInfo.error = error.message;
      this.simulators.set(simulatorId, simulatorInfo);
      throw error;
    }
  }

  async listSimulators(): Promise<SimulatorInfo[]> {
    try {
      // Obtener contenedores reales de Docker
      const containers = await this.docker.listContainers({
        all: true,
        filters: {
          label: ['app=iot-simulator', 'managed-by=reservas-backend']
        }
      });

      // Sincronizar con nuestro mapa interno
      const activeContainerIds = new Set(containers.map(c => c.Id));
      
      // Actualizar estados basado en Docker
      for (const [simulatorId, info] of this.simulators.entries()) {
        if (info.containerId && !activeContainerIds.has(info.containerId)) {
          info.status = 'stopped';
        }
      }

      // Agregar contenedores que no están en nuestro mapa
      for (const container of containers) {
        const existingSimulator = Array.from(this.simulators.values())
          .find(s => s.containerId === container.Id);

        if (!existingSimulator) {
          const labels = container.Labels;
          const simulatorInfo: SimulatorInfo = {
            id: container.Names[0].replace('/', ''), // Remover el / inicial
            containerId: container.Id,
            lugarId: labels.lugar || 'UNKNOWN',
            espacioId: labels.espacio || 'UNKNOWN',
            status: container.State === 'running' ? 'running' : 'stopped',
            startedAt: new Date(container.Created * 1000)
          };

          this.simulators.set(simulatorInfo.id, simulatorInfo);
        }
      }

      return Array.from(this.simulators.values());

    } catch (error) {
      this.logger.error(`Failed to list simulators: ${error.message}`);
      throw error;
    }
  }

  async getSimulatorStatus(simulatorId: string): Promise<SimulatorInfo | null> {
    const info = this.simulators.get(simulatorId);
    if (!info) {
      return null;
    }

    // Verificar estado real del contenedor
    try {
      const container = this.docker.getContainer(info.containerId);
      const containerInfo = await container.inspect();
      
      info.status = containerInfo.State.Running ? 'running' : 'stopped';
      this.simulators.set(simulatorId, info);

    } catch (error) {
      info.status = 'error';
      info.error = error.message;
    }

    return info;
  }

  private async ensureSimulatorImage(): Promise<void> {
    try {
      // Verificar si la imagen del simulador real existe
      const images = await this.docker.listImages({
        filters: { reference: ['iot-simulator-real:latest'] }
      });

      if (images.length === 0) {
        this.logger.error('iot-simulator-real:latest image not found. Please build it first with: docker build -f Dockerfile.real -t iot-simulator-real:latest .');
        throw new Error('Simulator image not available. Build required.');
      } else {
        this.logger.log('iot-simulator-real:latest image is available');
      }
    } catch (error) {
      this.logger.error(`Failed to ensure simulator image: ${error.message}`);
      throw error;
    }
  }

  // Limpiar simuladores huérfanos al iniciar
  async cleanupOrphanedSimulators(): Promise<void> {
    try {
      const containers = await this.docker.listContainers({
        all: true,
        filters: {
          label: ['app=iot-simulator', 'managed-by=reservas-backend']
        }
      });

      for (const container of containers) {
        if (container.State !== 'running') {
          try {
            const dockerContainer = this.docker.getContainer(container.Id);
            await dockerContainer.remove();
            this.logger.log(`Cleaned up orphaned container: ${container.Names[0]}`);
          } catch (error) {
            this.logger.error(`Failed to cleanup container ${container.Id}: ${error.message}`);
          }
        }
      }
    } catch (error) {
      this.logger.error(`Failed to cleanup orphaned simulators: ${error.message}`);
    }
  }
}
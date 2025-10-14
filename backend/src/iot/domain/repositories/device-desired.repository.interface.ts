import { DeviceDesired } from '../entities/device-desired.entity';

/**
 * Puerto/Interface para el repositorio de Configuración Deseada de Dispositivos
 */
export interface IDeviceDesiredRepository {
  findAll(options?: {
    page?: number;
    pageSize?: number;
  }): Promise<{ devices: DeviceDesired[]; total: number }>;
  findOne(espacioId: string): Promise<DeviceDesired | null>;
  findByEspacio(espacioId: string): Promise<DeviceDesired | null>;
  create(deviceDesired: Partial<DeviceDesired>): Promise<DeviceDesired>;
  upsert(deviceDesired: Partial<DeviceDesired>): Promise<DeviceDesired>;
  update(
    espacioId: string,
    deviceDesired: Partial<DeviceDesired>,
  ): Promise<DeviceDesired>;
  remove(espacioId: string): Promise<void>;
}

export const DEVICE_DESIRED_REPOSITORY_TOKEN = 'DEVICE_DESIRED_REPOSITORY';

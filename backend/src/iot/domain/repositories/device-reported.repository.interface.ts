import { DeviceReported } from '../entities/device-reported.entity';

/**
 * Puerto/Interface para el repositorio de Estado Reportado de Dispositivos
 */
export interface IDeviceReportedRepository {
  findAll(options?: {
    page?: number;
    pageSize?: number;
  }): Promise<{ devices: DeviceReported[]; total: number }>;
  findOne(espacioId: string): Promise<DeviceReported | null>;
  findByEspacio(espacioId: string): Promise<DeviceReported | null>;
  findLatestByEspacio(espacioId: string): Promise<DeviceReported | null>;
  findStaleDevices(thresholdMinutes?: number): Promise<DeviceReported[]>;
  create(deviceReported: Partial<DeviceReported>): Promise<DeviceReported>;
  upsert(deviceReported: Partial<DeviceReported>): Promise<DeviceReported>;
  update(
    espacioId: string,
    deviceReported: Partial<DeviceReported>,
  ): Promise<DeviceReported>;
  remove(espacioId: string): Promise<void>;
}

export const DEVICE_REPORTED_REPOSITORY_TOKEN = 'DEVICE_REPORTED_REPOSITORY';

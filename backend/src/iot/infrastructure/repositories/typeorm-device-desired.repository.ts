import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceDesired } from '../../domain/entities/device-desired.entity';
import type { IDeviceDesiredRepository } from '../../domain/repositories/device-desired.repository.interface';

/**
 * Implementación de infraestructura del repositorio de Configuración Deseada usando TypeORM
 */
@Injectable()
export class TypeOrmDeviceDesiredRepository
  implements IDeviceDesiredRepository
{
  constructor(
    @InjectRepository(DeviceDesired)
    private readonly deviceDesiredRepository: Repository<DeviceDesired>,
  ) {}

  async findAll(options?: { page?: number; pageSize?: number }) {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [devices, total] = await this.deviceDesiredRepository.findAndCount({
      skip: offset,
      take: pageSize,
      order: { espacioId: 'ASC' },
    });

    return { devices, total };
  }

  async findOne(espacioId: string): Promise<DeviceDesired | null> {
    return await this.deviceDesiredRepository.findOne({
      where: { espacioId },
    });
  }

  async findByEspacio(espacioId: string): Promise<DeviceDesired | null> {
    return await this.findOne(espacioId);
  }

  async create(deviceDesired: Partial<DeviceDesired>): Promise<DeviceDesired> {
    const newDevice = this.deviceDesiredRepository.create(deviceDesired);
    return await this.deviceDesiredRepository.save(newDevice);
  }

  async upsert(deviceDesired: Partial<DeviceDesired>): Promise<DeviceDesired> {
    if (!deviceDesired.espacioId) {
      throw new Error('espacioId is required for upsert');
    }

    const existing = await this.findOne(deviceDesired.espacioId);

    if (existing) {
      await this.deviceDesiredRepository.update(
        deviceDesired.espacioId,
        deviceDesired,
      );
      const updated = await this.findOne(deviceDesired.espacioId);
      if (!updated) {
        throw new Error('Device not found after update');
      }
      return updated;
    } else {
      return await this.create(deviceDesired);
    }
  }

  async update(
    espacioId: string,
    deviceDesired: Partial<DeviceDesired>,
  ): Promise<DeviceDesired> {
    await this.deviceDesiredRepository.update(espacioId, deviceDesired);
    const updatedDevice = await this.findOne(espacioId);
    if (!updatedDevice) {
      throw new Error('Device not found after update');
    }
    return updatedDevice;
  }

  async remove(espacioId: string): Promise<void> {
    await this.deviceDesiredRepository.delete(espacioId);
  }
}

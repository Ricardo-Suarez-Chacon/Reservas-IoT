import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceReported } from '../../domain/entities/device-reported.entity';
import type { IDeviceReportedRepository } from '../../domain/repositories/device-reported.repository.interface';

/**
 * Implementación de infraestructura del repositorio de Estado Reportado usando TypeORM
 */
@Injectable()
export class TypeOrmDeviceReportedRepository
  implements IDeviceReportedRepository
{
  constructor(
    @InjectRepository(DeviceReported)
    private readonly deviceReportedRepository: Repository<DeviceReported>,
  ) {}

  async findAll(options?: { page?: number; pageSize?: number }) {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [devices, total] = await this.deviceReportedRepository.findAndCount({
      skip: offset,
      take: pageSize,
      order: { ts: 'DESC' },
    });

    return { devices, total };
  }

  async findOne(espacioId: string): Promise<DeviceReported | null> {
    return await this.deviceReportedRepository.findOne({
      where: { espacioId },
    });
  }

  async findByEspacio(espacioId: string): Promise<DeviceReported | null> {
    return await this.findOne(espacioId);
  }

  async findLatestByEspacio(espacioId: string): Promise<DeviceReported | null> {
    return await this.deviceReportedRepository.findOne({
      where: { espacioId },
      order: { ts: 'DESC' },
    });
  }

  async findStaleDevices(
    thresholdMinutes: number = 15,
  ): Promise<DeviceReported[]> {
    const thresholdTime = new Date();
    thresholdTime.setMinutes(thresholdTime.getMinutes() - thresholdMinutes);

    return await this.deviceReportedRepository
      .createQueryBuilder('device')
      .where('device.ts < :thresholdTime', { thresholdTime })
      .getMany();
  }

  async create(
    deviceReported: Partial<DeviceReported>,
  ): Promise<DeviceReported> {
    const newDevice = this.deviceReportedRepository.create(deviceReported);
    return await this.deviceReportedRepository.save(newDevice);
  }

  async upsert(
    deviceReported: Partial<DeviceReported>,
  ): Promise<DeviceReported> {
    if (!deviceReported.espacioId) {
      throw new Error('espacioId is required for upsert');
    }

    const existing = await this.findOne(deviceReported.espacioId);

    if (existing) {
      await this.deviceReportedRepository.update(
        deviceReported.espacioId,
        deviceReported,
      );
      const updated = await this.findOne(deviceReported.espacioId);
      if (!updated) {
        throw new Error('Device not found after update');
      }
      return updated;
    } else {
      return await this.create(deviceReported);
    }
  }

  async update(
    espacioId: string,
    deviceReported: Partial<DeviceReported>,
  ): Promise<DeviceReported> {
    await this.deviceReportedRepository.update(espacioId, deviceReported);
    const updatedDevice = await this.findOne(espacioId);
    if (!updatedDevice) {
      throw new Error('Device not found after update');
    }
    return updatedDevice;
  }

  async remove(espacioId: string): Promise<void> {
    await this.deviceReportedRepository.delete(espacioId);
  }
}

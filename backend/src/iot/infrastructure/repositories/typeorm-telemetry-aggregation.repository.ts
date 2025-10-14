import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { TelemetryAggregations } from '../../domain/entities/telemetry-aggregation.entity';
import type { ITelemetryAggregationRepository } from '../../domain/repositories/telemetry-aggregation.repository.interface';

/**
 * Implementación de infraestructura del repositorio de Agregaciones de Telemetría usando TypeORM
 */
@Injectable()
export class TypeOrmTelemetryAggregationRepository
  implements ITelemetryAggregationRepository
{
  constructor(
    @InjectRepository(TelemetryAggregations)
    private readonly telemetryRepository: Repository<TelemetryAggregations>,
  ) {}

  async findAll(options?: { page?: number; pageSize?: number }) {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [aggregations, total] = await this.telemetryRepository.findAndCount({
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { timestampAgregacion: 'DESC' },
    });

    return { aggregations, total };
  }

  async findOne(
    espacioId: string,
    timestampAgregacion: Date,
  ): Promise<TelemetryAggregations | null> {
    return await this.telemetryRepository.findOne({
      where: { espacioId, timestampAgregacion },
      relations: ['espacio'],
    });
  }

  async findByEspacio(
    espacioId: string,
    options?: {
      page?: number;
      pageSize?: number;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{ aggregations: TelemetryAggregations[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const queryBuilder = this.telemetryRepository
      .createQueryBuilder('telemetry')
      .leftJoinAndSelect('telemetry.espacio', 'espacio')
      .where('telemetry.espacioId = :espacioId', { espacioId });

    if (options?.startDate) {
      queryBuilder.andWhere('telemetry.timestampAgregacion >= :startDate', {
        startDate: options.startDate,
      });
    }

    if (options?.endDate) {
      queryBuilder.andWhere('telemetry.timestampAgregacion <= :endDate', {
        endDate: options.endDate,
      });
    }

    const [aggregations, total] = await queryBuilder
      .orderBy('telemetry.timestampAgregacion', 'DESC')
      .skip(offset)
      .take(pageSize)
      .getManyAndCount();

    return { aggregations, total };
  }

  async findByDateRange(
    startDate: Date,
    endDate: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ aggregations: TelemetryAggregations[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [aggregations, total] = await this.telemetryRepository.findAndCount({
      where: {
        timestampAgregacion: Between(startDate, endDate),
      },
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { timestampAgregacion: 'DESC' },
    });

    return { aggregations, total };
  }

  async create(
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations> {
    const newAggregation = this.telemetryRepository.create(aggregation);
    return await this.telemetryRepository.save(newAggregation);
  }

  async upsert(
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations> {
    if (!aggregation.espacioId || !aggregation.timestampAgregacion) {
      throw new Error(
        'espacioId and timestampAgregacion are required for upsert',
      );
    }

    const existing = await this.findOne(
      aggregation.espacioId,
      aggregation.timestampAgregacion,
    );

    if (existing) {
      await this.telemetryRepository.update(
        {
          espacioId: aggregation.espacioId,
          timestampAgregacion: aggregation.timestampAgregacion,
        },
        aggregation,
      );
      const updated = await this.findOne(
        aggregation.espacioId,
        aggregation.timestampAgregacion,
      );
      if (!updated) {
        throw new Error('Aggregation not found after update');
      }
      return updated;
    } else {
      return await this.create(aggregation);
    }
  }

  async update(
    espacioId: string,
    timestampAgregacion: Date,
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations> {
    await this.telemetryRepository.update(
      { espacioId, timestampAgregacion },
      aggregation,
    );
    const updatedAggregation = await this.findOne(
      espacioId,
      timestampAgregacion,
    );
    if (!updatedAggregation) {
      throw new Error('Aggregation not found after update');
    }
    return updatedAggregation;
  }

  async remove(espacioId: string, timestampAgregacion: Date): Promise<void> {
    await this.telemetryRepository.delete({ espacioId, timestampAgregacion });
  }
}

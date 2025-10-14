import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Alerta, AlertaKind } from '../../domain/entities/alerta.entity';
import type { IAlertaRepository } from '../../domain/repositories/alerta.repository.interface';

/**
 * Implementación de infraestructura del repositorio de Alertas usando TypeORM
 */
@Injectable()
export class TypeOrmAlertaRepository implements IAlertaRepository {
  constructor(
    @InjectRepository(Alerta)
    private readonly alertaRepository: Repository<Alerta>,
  ) {}

  async findAll(options?: { page?: number; pageSize?: number }) {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [alertas, total] = await this.alertaRepository.findAndCount({
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { startedAt: 'DESC' },
    });

    return { alertas, total };
  }

  async findOne(id: string): Promise<Alerta | null> {
    return await this.alertaRepository.findOne({
      where: { id },
      relations: ['espacio'],
    });
  }

  async findByEspacio(
    espacioId: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ alertas: Alerta[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const [alertas, total] = await this.alertaRepository.findAndCount({
      where: { espacioId },
      skip: offset,
      take: pageSize,
      relations: ['espacio'],
      order: { startedAt: 'DESC' },
    });

    return { alertas, total };
  }

  async findActiveByEspacioAndKind(
    espacioId: string,
    kind: AlertaKind,
  ): Promise<Alerta | null> {
    return await this.alertaRepository.findOne({
      where: {
        espacioId,
        kind,
        resolvedAt: IsNull(),
      },
      relations: ['espacio'],
    });
  }

  async findActiveAlerts(): Promise<Alerta[]> {
    return await this.alertaRepository.find({
      where: { resolvedAt: IsNull() },
      relations: ['espacio'],
      order: { startedAt: 'DESC' },
    });
  }

  async findByDateRange(
    startDate: Date,
    endDate: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ alertas: Alerta[]; total: number }> {
    const page = options?.page || 1;
    const pageSize = options?.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const queryBuilder = this.alertaRepository
      .createQueryBuilder('alerta')
      .leftJoinAndSelect('alerta.espacio', 'espacio')
      .where('alerta.startedAt >= :startDate', { startDate })
      .andWhere('alerta.startedAt <= :endDate', { endDate })
      .orderBy('alerta.startedAt', 'DESC')
      .skip(offset)
      .take(pageSize);

    const [alertas, total] = await queryBuilder.getManyAndCount();

    return { alertas, total };
  }

  async create(alerta: Partial<Alerta>): Promise<Alerta> {
    const newAlerta = this.alertaRepository.create(alerta);
    return await this.alertaRepository.save(newAlerta);
  }

  async update(id: string, alerta: Partial<Alerta>): Promise<Alerta> {
    // Convertir metaJson a formato compatible con TypeORM
    const updateData = { ...alerta };
    if (updateData.metaJson !== undefined) {
      updateData.metaJson = updateData.metaJson as any;
    }

    await this.alertaRepository.update(id, updateData as any);
    const updatedAlerta = await this.findOne(id);
    if (!updatedAlerta) {
      throw new Error('Alerta not found after update');
    }
    return updatedAlerta;
  }

  async resolve(id: string, resolvedAt?: Date): Promise<Alerta> {
    const resolveTime = resolvedAt || new Date();
    await this.alertaRepository.update(id, { resolvedAt: resolveTime });
    const resolvedAlerta = await this.findOne(id);
    if (!resolvedAlerta) {
      throw new Error('Alerta not found after resolve');
    }
    return resolvedAlerta;
  }

  async remove(id: string): Promise<void> {
    await this.alertaRepository.delete(id);
  }
}

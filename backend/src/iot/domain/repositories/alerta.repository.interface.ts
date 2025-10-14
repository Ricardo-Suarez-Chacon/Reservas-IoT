import { Alerta, AlertaKind } from '../entities/alerta.entity';

/**
 * Puerto/Interface para el repositorio de Alertas
 */
export interface IAlertaRepository {
  findAll(options?: {
    page?: number;
    pageSize?: number;
  }): Promise<{ alertas: Alerta[]; total: number }>;
  findOne(id: string): Promise<Alerta | null>;
  findByEspacio(
    espacioId: string,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ alertas: Alerta[]; total: number }>;
  findActiveByEspacioAndKind(
    espacioId: string,
    kind: AlertaKind,
  ): Promise<Alerta | null>;
  findActiveAlerts(): Promise<Alerta[]>;
  findByDateRange(
    startDate: Date,
    endDate: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ alertas: Alerta[]; total: number }>;
  create(alerta: Partial<Alerta>): Promise<Alerta>;
  update(id: string, alerta: Partial<Alerta>): Promise<Alerta>;
  resolve(id: string, resolvedAt?: Date): Promise<Alerta>;
  remove(id: string): Promise<void>;
}

export const ALERTA_REPOSITORY_TOKEN = 'ALERTA_REPOSITORY';

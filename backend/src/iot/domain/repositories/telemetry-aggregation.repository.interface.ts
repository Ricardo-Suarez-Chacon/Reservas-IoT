import { TelemetryAggregations } from '../entities/telemetry-aggregation.entity';

/**
 * Puerto/Interface para el repositorio de Agregaciones de Telemetría
 */
export interface ITelemetryAggregationRepository {
  findAll(options?: {
    page?: number;
    pageSize?: number;
  }): Promise<{ aggregations: TelemetryAggregations[]; total: number }>;
  findOne(
    espacioId: string,
    timestampAgregacion: Date,
  ): Promise<TelemetryAggregations | null>;
  findByEspacio(
    espacioId: string,
    options?: {
      page?: number;
      pageSize?: number;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{ aggregations: TelemetryAggregations[]; total: number }>;
  findByDateRange(
    startDate: Date,
    endDate: Date,
    options?: { page?: number; pageSize?: number },
  ): Promise<{ aggregations: TelemetryAggregations[]; total: number }>;
  create(
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations>;
  upsert(
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations>;
  update(
    espacioId: string,
    timestampAgregacion: Date,
    aggregation: Partial<TelemetryAggregations>,
  ): Promise<TelemetryAggregations>;
  remove(espacioId: string, timestampAgregacion: Date): Promise<void>;
}

export const TELEMETRY_AGGREGATION_REPOSITORY_TOKEN =
  'TELEMETRY_AGGREGATION_REPOSITORY';

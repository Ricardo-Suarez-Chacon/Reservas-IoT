import { Lugar } from '../entities/lugar.entity';

/**
 * 🔍 Opciones avanzadas de consulta para lugares
 */
export interface LugarQueryOptions {
  // Paginación
  page?: number;
  per_page?: number;
  
  // Ordenamiento
  orderBy?: string;
  
  // Filtros
  pais?: string;
  ciudad?: string;
  tipoEdificacion?: string;
  search?: string;
}

/**
 * 📊 Resultado paginado de lugares
 */
export interface PaginatedLugaresResult {
  lugares: Lugar[];
  total: number;
  page: number;
  per_page: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/**
 * Puerto/Interface para el repositorio de Lugares
 * Define el contrato que debe cumplir cualquier implementación de persistencia
 */
export interface ILugarRepository {
  /**
   * Buscar lugares con opciones avanzadas de consulta
   */
  findAll(options?: LugarQueryOptions): Promise<PaginatedLugaresResult>;
  
  /**
   * Buscar un lugar por ID
   */
  findOne(id: string): Promise<Lugar | null>;
  
  /**
   * Crear un nuevo lugar
   */
  create(lugar: Partial<Lugar>): Promise<Lugar>;
  
  /**
   * Actualizar un lugar existente
   */
  update(id: string, lugar: Partial<Lugar>): Promise<Lugar>;
  
  /**
   * Eliminar un lugar
   */
  remove(id: string): Promise<void>;
}

export const LUGAR_REPOSITORY_TOKEN = 'LUGAR_REPOSITORY';

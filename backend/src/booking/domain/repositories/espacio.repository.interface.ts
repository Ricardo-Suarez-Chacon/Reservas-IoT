import { Espacio } from '../entities/espacio.entity';

/**
 * 🔍 Opciones avanzadas de consulta para espacios
 */
export interface EspacioQueryOptions {
  // Paginación
  page?: number;
  per_page?: number;
  
  // Filtros
  lugarId?: string;
  
  // Opciones de carga
  includeLugar?: boolean;
}

/**
 * 📊 Resultado paginado de espacios
 */
export interface PaginatedEspaciosResult {
  espacios: Espacio[];
  total: number;
  page: number;
  per_page: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/**
 * Puerto/Interface para el repositorio de Espacios
 * Define el contrato que debe cumplir cualquier implementación de persistencia
 */
export interface IEspacioRepository {
  /**
   * Buscar espacios con opciones avanzadas de consulta
   */
  findAll(options?: EspacioQueryOptions): Promise<PaginatedEspaciosResult>;
  
  /**
   * Buscar un espacio por ID
   */
  findOne(id: string): Promise<Espacio | null>;
  
  /**
   * Buscar espacios por lugar (método legacy - mantenido para compatibilidad)
   */
  findByLugar(lugarId: string): Promise<Espacio[]>;
  
  /**
   * Crear un nuevo espacio
   */
  create(espacio: Partial<Espacio>): Promise<Espacio>;
  
  /**
   * Actualizar un espacio existente
   */
  update(id: string, espacio: Partial<Espacio>): Promise<Espacio>;
  
  /**
   * Eliminar un espacio
   */
  remove(id: string): Promise<void>;
}

export const ESPACIO_REPOSITORY_TOKEN = 'ESPACIO_REPOSITORY';

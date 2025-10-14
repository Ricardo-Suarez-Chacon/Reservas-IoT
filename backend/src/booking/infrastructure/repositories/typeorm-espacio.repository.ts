import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Espacio } from '../../domain/entities/espacio.entity';
import { 
  IEspacioRepository, 
  EspacioQueryOptions, 
  PaginatedEspaciosResult 
} from '../../domain/repositories/espacio.repository.interface';

/**
 * 🏗️ Implementación de infraestructura del repositorio de Espacios usando TypeORM
 * 
 * Proporciona funcionalidades avanzadas de consulta:
 * - Filtrado por lugar específico
 * - Paginación flexible
 * - Carga opcional de relaciones
 */
@Injectable()
export class TypeOrmEspacioRepository implements IEspacioRepository {
  constructor(
    @InjectRepository(Espacio)
    private readonly espacioRepository: Repository<Espacio>,
  ) {}

  /**
   * 🔍 Buscar espacios con opciones avanzadas
   */
  async findAll(options?: EspacioQueryOptions): Promise<PaginatedEspaciosResult> {
    const page = options?.page || 1;
    const per_page = Math.min(options?.per_page || 20, 100); // Máximo 100
    const offset = (page - 1) * per_page;

    // Construir query builder
    let queryBuilder = this.espacioRepository.createQueryBuilder('espacio');

    // Incluir relación con lugar si se solicita
    if (options?.includeLugar !== false) {
      queryBuilder = queryBuilder.leftJoinAndSelect('espacio.lugar', 'lugar');
    }

    // Aplicar filtro por lugar si se especifica
    if (options?.lugarId) {
      queryBuilder = queryBuilder.where('espacio.lugarId = :lugarId', {
        lugarId: options.lugarId
      });
    }

    // Aplicar ordenamiento por defecto
    queryBuilder = queryBuilder.orderBy('espacio.nombre', 'ASC');

    // Ejecutar consulta con paginación
    const [espacios, total] = await queryBuilder
      .skip(offset)
      .take(per_page)
      .getManyAndCount();

    // Calcular metadatos de paginación
    const totalPages = Math.ceil(total / per_page);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      espacios,
      total,
      page,
      per_page,
      totalPages,
      hasPrevious,
      hasNext,
    };
  }

  /**
   * 🔍 Buscar un espacio por ID
   */
  async findOne(id: string): Promise<Espacio | null> {
    return await this.espacioRepository.findOne({
      where: { id },
      relations: ['lugar'],
    });
  }

  /**
   * 📍 Buscar espacios por lugar (método legacy - mantenido para compatibilidad)
   */
  async findByLugar(lugarId: string): Promise<Espacio[]> {
    return await this.espacioRepository.find({
      where: { lugarId },
      relations: ['lugar'],
      order: { nombre: 'ASC' },
    });
  }

  /**
   * ➕ Crear un nuevo espacio
   */
  async create(espacio: Partial<Espacio>): Promise<Espacio> {
    const newEspacio = this.espacioRepository.create(espacio);
    return await this.espacioRepository.save(newEspacio);
  }

  /**
   * 🔄 Actualizar un espacio existente
   */
  async update(id: string, espacio: Partial<Espacio>): Promise<Espacio> {
    await this.espacioRepository.update(id, espacio);
    const updatedEspacio = await this.findOne(id);
    if (!updatedEspacio) {
      throw new Error('Espacio not found after update');
    }
    return updatedEspacio;
  }

  /**
   * 🗑️ Eliminar un espacio
   */
  async remove(id: string): Promise<void> {
    await this.espacioRepository.delete(id);
  }
}

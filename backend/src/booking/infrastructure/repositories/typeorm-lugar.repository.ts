import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Lugar } from '../../domain/entities/lugar.entity';
import { 
  ILugarRepository, 
  LugarQueryOptions, 
  PaginatedLugaresResult 
} from '../../domain/repositories/lugar.repository.interface';

/**
 * 🏗️ Implementación de infraestructura del repositorio de Lugares usando TypeORM
 * 
 * Proporciona funcionalidades avanzadas de consulta:
 * - Paginación flexible
 * - Ordenamiento por múltiples campos
 * - Filtros por país, ciudad, tipo
 * - Búsqueda libre en múltiples campos
 */
@Injectable()
export class TypeOrmLugarRepository implements ILugarRepository {
  constructor(
    @InjectRepository(Lugar)
    private readonly lugarRepository: Repository<Lugar>,
  ) {}

  /**
   * 🔍 Buscar lugares con opciones avanzadas
   */
  async findAll(options?: LugarQueryOptions): Promise<PaginatedLugaresResult> {
    const page = options?.page || 1;
    const per_page = Math.min(options?.per_page || 20, 100); // Máximo 100
    const offset = (page - 1) * per_page;

    // Construir query builder
    let queryBuilder = this.lugarRepository.createQueryBuilder('lugar');

    // Aplicar filtros
    queryBuilder = this.applyFilters(queryBuilder, options);

    // Aplicar ordenamiento
    queryBuilder = this.applyOrderBy(queryBuilder, options?.orderBy);

    // Ejecutar consulta con paginación
    const [lugares, total] = await queryBuilder
      .skip(offset)
      .take(per_page)
      .getManyAndCount();

    // Calcular metadatos de paginación
    const totalPages = Math.ceil(total / per_page);
    const hasPrevious = page > 1;
    const hasNext = page < totalPages;

    return {
      lugares,
      total,
      page,
      per_page,
      totalPages,
      hasPrevious,
      hasNext,
    };
  }

  /**
   * 🎯 Aplicar filtros a la consulta
   */
  private applyFilters(
    queryBuilder: SelectQueryBuilder<Lugar>, 
    options?: LugarQueryOptions
  ): SelectQueryBuilder<Lugar> {
    
    // Filtro por país
    if (options?.pais) {
      queryBuilder.andWhere('LOWER(lugar.pais) LIKE LOWER(:pais)', {
        pais: `%${options.pais}%`
      });
    }

    // Filtro por ciudad
    if (options?.ciudad) {
      queryBuilder.andWhere('LOWER(lugar.ciudad) LIKE LOWER(:ciudad)', {
        ciudad: `%${options.ciudad}%`
      });
    }

    // Filtro por tipo de edificación
    if (options?.tipoEdificacion) {
      queryBuilder.andWhere('lugar.tipoEdificacion = :tipoEdificacion', {
        tipoEdificacion: options.tipoEdificacion
      });
    }

    // Búsqueda libre en múltiples campos
    if (options?.search) {
      const searchTerm = `%${options.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(lugar.nombre) LIKE :search OR ' +
        'LOWER(lugar.pais) LIKE :search OR ' +
        'LOWER(lugar.ciudad) LIKE :search OR ' +
        'LOWER(lugar.sucursalId) LIKE :search)',
        { search: searchTerm }
      );
    }

    return queryBuilder;
  }

  /**
   * 📊 Aplicar ordenamiento a la consulta
   */
  private applyOrderBy(
    queryBuilder: SelectQueryBuilder<Lugar>, 
    orderBy?: string
  ): SelectQueryBuilder<Lugar> {
    
    if (!orderBy) {
      // Ordenamiento por defecto
      return queryBuilder.orderBy('lugar.nombre', 'ASC');
    }

    // Campos válidos para ordenamiento
    const validFields = ['nombre', 'pais', 'ciudad', 'tipoEdificacion', 'created_at'];
    
    // Parsear string de ordenamiento
    const sortParts = orderBy.split(',').map(part => part.trim());
    let isFirst = true;

    for (const part of sortParts) {
      let field: string;
      let direction: 'ASC' | 'DESC' = 'ASC';

      // Parsear campo y dirección
      if (part.includes(':')) {
        const [fieldPart, directionPart] = part.split(':');
        field = fieldPart.trim();
        direction = directionPart.trim().toLowerCase() === 'desc' ? 'DESC' : 'ASC';
      } else {
        field = part;
      }

      // Validar campo
      if (!validFields.includes(field)) {
        continue; // Saltar campos inválidos
      }

      // Mapear campos especiales
      const mappedField = field === 'created_at' ? 'lugar.id' : `lugar.${field}`;

      // Aplicar ordenamiento
      if (isFirst) {
        queryBuilder.orderBy(mappedField, direction);
        isFirst = false;
      } else {
        queryBuilder.addOrderBy(mappedField, direction);
      }
    }

    // Si no se aplicó ningún ordenamiento válido, usar el por defecto
    if (isFirst) {
      queryBuilder.orderBy('lugar.nombre', 'ASC');
    }

    return queryBuilder;
  }

  /**
   * 🔍 Buscar un lugar por ID
   */
  async findOne(id: string): Promise<Lugar | null> {
    return await this.lugarRepository.findOne({ where: { id } });
  }

  /**
   * ➕ Crear un nuevo lugar
   */
  async create(lugar: Partial<Lugar>): Promise<Lugar> {
    const newLugar = this.lugarRepository.create(lugar);
    return await this.lugarRepository.save(newLugar);
  }

  /**
   * 🔄 Actualizar un lugar existente
   */
  async update(id: string, lugar: Partial<Lugar>): Promise<Lugar> {
    await this.lugarRepository.update(id, lugar);
    const updatedLugar = await this.findOne(id);
    if (!updatedLugar) {
      throw new Error('Lugar not found after update');
    }
    return updatedLugar;
  }

  /**
   * 🗑️ Eliminar un lugar
   */
  async remove(id: string): Promise<void> {
    await this.lugarRepository.delete(id);
  }
}

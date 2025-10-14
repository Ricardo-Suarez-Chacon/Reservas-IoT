import { useState, useCallback } from 'react';
import { useRecoilState } from 'recoil';
import type { RecoilState } from 'recoil';

// Interfaz genérica para servicios CRUD
interface CrudService<T, CreateRequest, UpdateRequest = Partial<CreateRequest>> {
  getAll: (params?: any) => Promise<T[] | { data?: T[]; lugares?: T[]; pagination?: any }>; // Soporte para LugaresResponse
  getAllSimple?: () => Promise<T[]>; // Método legacy opcional
  getById?: (id: string) => Promise<T>;
  create: (data: CreateRequest) => Promise<T>;
  update: (id: string, data: UpdateRequest) => Promise<T>;
  delete: (id: string) => Promise<void>;
}

// Interfaz para entidades con ID
interface Entity {
  id: string;
}

// Interfaz para estado de la aplicación
interface AppState {
  loading: boolean;
  error: string | null;
}

export function useGenericCrud<T extends Entity, CreateRequest, UpdateRequest = Partial<CreateRequest>>(
  entityAtom: RecoilState<T[]>,
  appStateAtom: RecoilState<AppState>,
  service: CrudService<T, CreateRequest, UpdateRequest>
) {
  const [entities, setEntities] = useRecoilState(entityAtom);
  const [appState, setAppState] = useRecoilState(appStateAtom);
  const [isLoading, setIsLoading] = useState(false);

  // Estado extendido para paginación
  const [paginationState, setPaginationState] = useState<{
    totalCount?: number;
    currentPage?: number;
    totalPages?: number;
    hasMore?: boolean;
  }>({});

  // Cargar todas las entidades
  const loadEntities = useCallback(async (params?: any) => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, loading: true, error: null }));
      
      const response = await service.getAll(params);
      
      let entitiesArray: T[];
      let pagination: any = {};
      
      // Manejar respuesta simple o paginada
      if (Array.isArray(response)) {
        entitiesArray = response;
      } else {
        // Soporte para diferentes formatos de respuesta del backend
        entitiesArray = response.data || response.lugares || [];
        pagination = response.pagination || {};
      }
      
      setEntities(entitiesArray);
      setPaginationState({
        totalCount: pagination.total || entitiesArray.length,
        currentPage: pagination.page || 1,
        totalPages: pagination.total_pages || 1,
        hasMore: pagination.hasMore || false
      });
      
      setAppState(prev => ({ ...prev, loading: false }));
      return response;
    } catch (error: any) {
      console.error('Error loading entities:', error);
      setAppState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message || 'Error al cargar datos' 
      }));
      setEntities([]);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [service, setEntities, setAppState]);

  // Crear entidad
  const createEntity = useCallback(async (data: CreateRequest): Promise<T | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const newEntity = await service.create(data);
      setEntities(prev => [...prev, newEntity]);
      
      return newEntity;
    } catch (error: any) {
      console.error('Error creating entity:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al crear' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [service, setEntities, setAppState]);

  // Actualizar entidad
  const updateEntity = useCallback(async (id: string, data: UpdateRequest): Promise<T | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const updatedEntity = await service.update(id, data);
      setEntities(prev => prev.map(entity => 
        entity.id === id ? updatedEntity : entity
      ));
      
      return updatedEntity;
    } catch (error: any) {
      console.error('Error updating entity:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al actualizar' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [service, setEntities, setAppState]);

  // Eliminar entidad
  const deleteEntity = useCallback(async (id: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      await service.delete(id);
      setEntities(prev => prev.filter(entity => entity.id !== id));
      
      return true;
    } catch (error: any) {
      console.error('Error deleting entity:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al eliminar' 
      }));
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [service, setEntities, setAppState]);

  // Obtener entidad por ID (si el servicio lo soporta)
  const getEntityById = useCallback(async (id: string): Promise<T | null> => {
    if (!service.getById) {
      console.warn('getById not supported by this service');
      return null;
    }

    try {
      setIsLoading(true);
      const entity = await service.getById(id);
      return entity;
    } catch (error: any) {
      console.error('Error getting entity by ID:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al obtener datos' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [service, setAppState]);

  return {
    // Datos
    entities,
    isLoading,
    error: appState.error,
    paginationState,
    
    // Operaciones
    loadEntities,
    createEntity,
    updateEntity,
    deleteEntity,
    getEntityById,
    
    // Utilidades
    setEntities,
    setPaginationState
  };
}
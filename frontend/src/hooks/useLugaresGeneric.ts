import { lugaresAtom, appStateAtom } from '../state/atoms';
import { lugaresService } from '../services/api';
import { useGenericCrud } from './useGenericCrud';
import type { Lugar, CreateLugarRequest } from '../types';

// Hook especializado para lugares usando el genérico
export function useLugaresGeneric() {
  const {
    entities: lugares,
    isLoading,
    error,
    paginationState,
    loadEntities,
    createEntity,
    updateEntity,
    deleteEntity,
    getEntityById
  } = useGenericCrud<Lugar, CreateLugarRequest>(
    lugaresAtom,
    appStateAtom,
    lugaresService
  );

  // Métodos específicos para lugares
  const loadLugares = () => loadEntities();
  const loadLugaresWithParams = (params?: any) => loadEntities(params);
  const createLugar = (data: CreateLugarRequest) => createEntity(data);
  const updateLugar = (id: string, data: Partial<CreateLugarRequest>) => updateEntity(id, data);
  const deleteLugar = (id: string) => deleteEntity(id);
  const getLugarById = (id: string) => getEntityById(id);

  return {
    lugares,
    isLoading,
    error,
    paginationState,
    loadLugares,
    loadLugaresWithParams,
    createLugar,
    updateLugar,
    deleteLugar,
    getLugarById
  };
}
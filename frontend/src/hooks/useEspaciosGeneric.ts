import { espaciosAtom, appStateAtom } from '../state/atoms';
import { espaciosService } from '../services/api';
import { useGenericCrud } from './useGenericCrud';
import type { Espacio, CreateEspacioRequest } from '../types';

// Hook especializado para espacios usando el genérico
export function useEspaciosGeneric() {
  const {
    entities: espacios,
    isLoading,
    error,
    createEntity,
    updateEntity,
    deleteEntity,
    getEntityById
  } = useGenericCrud<Espacio, CreateEspacioRequest>(
    espaciosAtom,
    appStateAtom,
    espaciosService
  );

  // Métodos específicos para espacios
  const createEspacio = (data: CreateEspacioRequest) => createEntity(data);
  const updateEspacio = (id: string, data: Partial<CreateEspacioRequest>) => updateEntity(id, data);
  const deleteEspacio = (id: string) => deleteEntity(id);
  const getEspacioById = (id: string) => getEntityById(id);

  // Método específico para cargar espacios por lugar
  const loadEspaciosByLugar = async (lugarId: string): Promise<Espacio[]> => {
    try {
      const espaciosDelLugar = await espaciosService.getByLugar(lugarId);
      return Array.isArray(espaciosDelLugar) ? espaciosDelLugar : [];
    } catch (error: any) {
      console.error('Error loading espacios by lugar:', error);
      return [];
    }
  };

  return {
    espacios,
    isLoading,
    error,
    loadEspaciosByLugar,
    createEspacio,
    updateEspacio,
    deleteEspacio,
    getEspacioById
  };
}
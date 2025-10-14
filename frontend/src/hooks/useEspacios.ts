import { useState, useEffect } from 'react';
import { useRecoilState } from 'recoil';
import { espaciosAtom, appStateAtom } from '../state/atoms';
import { espaciosService, reservasService } from '../services/api';
import type { Espacio, CreateEspacioRequest, CreateReservaRequest, Reserva } from '../types';

export const useEspacios = () => {
  const [espacios, setEspacios] = useRecoilState(espaciosAtom);
  const [appState, setAppState] = useRecoilState(appStateAtom);
  const [isLoading, setIsLoading] = useState(false);

  // Cargar espacios
  const loadEspacios = async () => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await espaciosService.getAll();
      setEspacios(data);
      
      setAppState(prev => ({ ...prev, loading: false }));
    } catch (error: any) {
      console.error('Error loading espacios:', error);
      setAppState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message || 'Error al cargar espacios' 
      }));
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar espacios por lugar
  const loadEspaciosByLugar = async (lugarId: string): Promise<Espacio[]> => {
    try {
      setIsLoading(true);
      const espaciosDelLugar = await espaciosService.getByLugar(lugarId);
      
      // Asegurar que siempre retornemos un array válido
      if (Array.isArray(espaciosDelLugar)) {
        return espaciosDelLugar;
      } else {
        console.warn('espaciosService.getByLugar returned non-array:', espaciosDelLugar);
        return [];
      }
    } catch (error: any) {
      console.error('Error loading espacios by lugar:', error);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar espacios por lugar con paginación
  const loadEspaciosByLugarWithPagination = async (
    lugarId: string, 
    page: number = 1, 
    perPage: number = 5
  ): Promise<{ espacios: Espacio[], pagination: any }> => {
    try {
      setIsLoading(true);
      const response = await espaciosService.getByLugarWithPagination(lugarId, page, perPage);
      return response;
    } catch (error: any) {
      console.error('Error loading espacios by lugar with pagination:', error);
      return { espacios: [], pagination: { currentPage: 1, totalPages: 1, totalCount: 0 } };
    } finally {
      setIsLoading(false);
    }
  };

  // Crear espacio
  const createEspacio = async (espacioData: CreateEspacioRequest): Promise<Espacio | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const newEspacio = await espaciosService.create(espacioData);
      setEspacios(prev => [...prev, newEspacio]);
      
      return newEspacio;
    } catch (error: any) {
      console.error('Error creating espacio:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al crear espacio' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Actualizar espacio
  const updateEspacio = async (id: string, espacioData: Partial<CreateEspacioRequest>): Promise<Espacio | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const updatedEspacio = await espaciosService.update(id, espacioData);
      setEspacios(prev => prev.map(espacio => 
        espacio.id === id ? updatedEspacio : espacio
      ));
      
      return updatedEspacio;
    } catch (error: any) {
      console.error('Error updating espacio:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al actualizar espacio' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Eliminar espacio
  const deleteEspacio = async (id: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      await espaciosService.delete(id);
      setEspacios(prev => prev.filter(espacio => espacio.id !== id));
      
      return true;
    } catch (error: any) {
      console.error('Error deleting espacio:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al eliminar espacio' 
      }));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Crear reserva
  const createReserva = async (reservaData: CreateReservaRequest): Promise<Reserva> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const newReserva = await reservasService.create(reservaData);
      
      return newReserva;
    } catch (error: any) {
      console.error('Error creating reserva:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al crear reserva' 
      }));
      throw error; // Propagar el error para que lo capture el componente padre
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar espacios al montar el hook
  useEffect(() => {
    if (espacios.length === 0) {
      loadEspacios();
    }
  }, []);

  return {
    espacios,
    isLoading,
    error: appState.error,
    loadEspacios,
    loadEspaciosByLugar,
    loadEspaciosByLugarWithPagination,
    createEspacio,
    updateEspacio,
    deleteEspacio,
    createReserva
  };
};
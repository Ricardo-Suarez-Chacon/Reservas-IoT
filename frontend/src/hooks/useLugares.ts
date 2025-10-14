import { useState, useEffect } from 'react';
import { useRecoilState } from 'recoil';
import { lugaresAtom, appStateAtom } from '../state/atoms';
import { lugaresService } from '../services/api';
import type { Lugar, CreateLugarRequest, LugarQueryParams, LugaresResponse } from '../types';

export const useLugares = () => {
  const [lugares, setLugares] = useRecoilState(lugaresAtom);
  const [appState, setAppState] = useRecoilState(appStateAtom);
  const [isLoading, setIsLoading] = useState(false);
  
  // Estado extendido para paginación
  const [paginationState, setPaginationState] = useState<{
    totalCount?: number;
    currentPage?: number;
    totalPages?: number;
    hasMore?: boolean;
  }>({});

  // Cargar lugares con parámetros opcionales (nueva funcionalidad)
  const loadLugaresWithParams = async (params?: LugarQueryParams): Promise<LugaresResponse | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, loading: true, error: null }));
      
      // Separar el parámetro append (que es solo para el frontend)
      const { append, ...backendParams } = params || {};
      
      const response = await lugaresService.getAll(backendParams);
      
      // Asegurar que response.lugares es un array
      const lugaresArray = Array.isArray(response.lugares) ? response.lugares : [];
      
      // Si no se especifica append o es false, reemplazar los datos
      if (!append) {
        setLugares(lugaresArray);
      } else {
        // Si append es true, agregar a los datos existentes
        setLugares(prev => {
          const currentLugares = Array.isArray(prev) ? prev : [];
          return [...currentLugares, ...lugaresArray];
        });
      }
      
      // Actualizar metadatos de paginación
      setPaginationState({
        totalCount: response.pagination?.total || 0,
        currentPage: response.pagination?.page || 1,
        totalPages: response.pagination?.total_pages || 1,
        hasMore: response.pagination?.hasMore || false
      });
      
      setAppState(prev => ({ ...prev, loading: false }));
      return response;
    } catch (error: any) {
      console.error('Error loading lugares with params:', error);
      setAppState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message || 'Error al cargar lugares' 
      }));
      
      // Asegurar que siempre hay un array
      setLugares([]);
      setPaginationState({
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        hasMore: false
      });
      
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar lugares (método legacy para retrocompatibilidad)
  const loadLugares = async () => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, loading: true, error: null }));
      
      const data = await lugaresService.getAllSimple();
      
      // Asegurar que data es un array
      const lugaresArray = Array.isArray(data) ? data : [];
      setLugares(lugaresArray);
      
      setAppState(prev => ({ ...prev, loading: false }));
    } catch (error: any) {
      console.error('Error loading lugares:', error);
      setAppState(prev => ({ 
        ...prev, 
        loading: false, 
        error: error.message || 'Error al cargar lugares' 
      }));
      
      // Asegurar que siempre hay un array
      setLugares([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Crear lugar
  const createLugar = async (lugarData: CreateLugarRequest): Promise<Lugar | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const newLugar = await lugaresService.create(lugarData);
      setLugares(prev => [...prev, newLugar]);
      
      return newLugar;
    } catch (error: any) {
      console.error('Error creating lugar:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al crear lugar' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Actualizar lugar
  const updateLugar = async (id: string, lugarData: Partial<CreateLugarRequest>): Promise<Lugar | null> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      const updatedLugar = await lugaresService.update(id, lugarData);
      setLugares(prev => prev.map(lugar => 
        lugar.id === id ? updatedLugar : lugar
      ));
      
      return updatedLugar;
    } catch (error: any) {
      console.error('Error updating lugar:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al actualizar lugar' 
      }));
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Eliminar lugar
  const deleteLugar = async (id: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      setAppState(prev => ({ ...prev, error: null }));
      
      await lugaresService.delete(id);
      setLugares(prev => prev.filter(lugar => lugar.id !== id));
      
      return true;
    } catch (error: any) {
      console.error('Error deleting lugar:', error);
      setAppState(prev => ({ 
        ...prev, 
        error: error.message || 'Error al eliminar lugar' 
      }));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Cargar lugares al montar el hook
  useEffect(() => {
    if (lugares.length === 0) {
      loadLugares().catch(error => {
        console.error('Error en loadLugares inicial:', error);
        // Asegurar que el estado sea consistente incluso si falla
        setLugares([]);
        setAppState(prev => ({ 
          ...prev, 
          loading: false, 
          error: 'Error de conexión con el servidor' 
        }));
      });
    }
  }, []);

  return {
    lugares,
    isLoading,
    error: appState.error,
    paginationState,
    loadLugares,
    loadLugaresWithParams,
    createLugar,
    updateLugar,
    deleteLugar
  };
};
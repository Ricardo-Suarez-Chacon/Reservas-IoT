import { useState } from 'react';
import { useRecoilValue } from 'recoil';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reservasService } from '../services/api';
import { reservasPaginationAtom } from '../state/atoms';
import type { Reserva, PaginationParams, PaginatedResponse } from '../types';

export const useReservas = () => {
  const queryClient = useQueryClient();
  const paginationState = useRecoilValue(reservasPaginationAtom);
  const [filters, setFilters] = useState<Record<string, any>>({});

  // Construir parámetros de la query
  const queryParams: PaginationParams = {
    page: paginationState.currentPage || 1,
    per_page: paginationState.perPage || 10,
    ...filters
  };

  // Query para obtener las reservas
  const {
    data: reservasData,
    isLoading,
    error,
    refetch
  } = useQuery<PaginatedResponse<Reserva>>({
    queryKey: ['reservas', queryParams],
    queryFn: () => {
      console.log('useReservas - Llamando a reservasService.getAll con params:', queryParams);
      return reservasService.getAll(queryParams);
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 3
  });



  const reservas = reservasData?.data || [];
  const totalItems = reservasData?.total || 0;
  const totalPages = reservasData?.last_page || 1;

  // Función para actualizar filtros
  const updateFilters = (newFilters: Record<string, any>) => {
    setFilters(newFilters);
  };

  // Función para limpiar filtros
  const clearFilters = () => {
    setFilters({});
  };

  // Función para invalidar cache y recargar
  const invalidateReservas = () => {
    queryClient.invalidateQueries({ queryKey: ['reservas'] });
  };

  return {
    reservas,
    isLoading,
    error,
    totalItems,
    totalPages,
    filters,
    updateFilters,
    clearFilters,
    refetch,
    invalidateReservas,
    paginationState: {
      currentPage: paginationState.currentPage,
      perPage: paginationState.perPage,
      total: totalItems,
      lastPage: totalPages
    }
  };
};
import { useState, useEffect } from 'react';
import { useRecoilValue } from 'recoil';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import GenericFilters from '../common/GenericFilters';
import LugarReservaCard from './LugarReservaCard';
import EspacioReservaCard from './EspacioReservaCard';
import type { FilterField } from '../common/GenericFilters';
import { useLugaresGeneric } from '../../hooks/useLugaresGeneric';
import { useEspacios } from '../../hooks/useEspacios';
import { userEmailAtom } from '../../state/atoms';
import { AMERICAN_COUNTRIES, getCitiesByCountry } from '../../data/locations';
import type { Espacio } from '../../types';

interface ReservaInterfaceProps {
  onReservar: (espacio: Espacio) => void;
}

export default function ReservaInterface({ onReservar }: ReservaInterfaceProps) {
  const userEmail = useRecoilValue(userEmailAtom);

  const { 
    lugares, 
    isLoading, 
    paginationState,
    loadLugaresWithParams
  } = useLugaresGeneric();
  
  const { loadEspaciosByLugar } = useEspacios();
  
  // Estados para filtros
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Opciones de elementos por página
  const itemsPerPageOptions = [5, 10, 20, 50];
  
  // Estados para espacios
  const [expandedLugares, setExpandedLugares] = useState<Set<string>>(new Set());
  const [lugarEspacios, setLugarEspacios] = useState<Record<string, Espacio[]>>({});
  const [allLugarEspacios, setAllLugarEspacios] = useState<Record<string, Espacio[]>>({});
  const [loadingEspacios, setLoadingEspacios] = useState<Set<string>>(new Set());
  
  // Estados para paginación de espacios
  const [espaciosPagination, setEspaciosPagination] = useState<Record<string, {
    currentPage: number;
    itemsPerPage: number;
    totalPages: number;
    totalCount: number;
  }>>({});
  
  const espaciosItemsPerPageOptions = [3, 5, 10, 15];

  // Cargar lugares al montar el componente
  useEffect(() => {
    loadLugaresWithParams({ page: 1, per_page: itemsPerPage });
  }, []);

  // Handler para cambio de país con carga reactiva
  const handleCountryFilterChange = (value: string) => {
    console.log('Filtro por país seleccionado:', value);
    setSelectedCountry(value);
    setSelectedCity('');
    setCurrentPage(1);
    
    const params: Record<string, any> = { page: 1, per_page: itemsPerPage };
    if (value) {
      params.pais = value;
    }
    console.log('Parámetros enviados al backend:', params);
    loadLugaresWithParams(params);
  };

  // Handler para cambio de ciudad con carga reactiva
  const handleCityFilterChange = (value: string) => {
    console.log('Filtro por ciudad seleccionado:', value);
    setSelectedCity(value);
    setCurrentPage(1);
    
    const params: Record<string, any> = { page: 1, per_page: itemsPerPage };
    if (selectedCountry) {
      params.pais = selectedCountry;
    }
    if (value) {
      params.ciudad = value;
    }
    console.log('Parámetros enviados al backend:', params);
    loadLugaresWithParams(params);
  };

  // Handler para cambio de página
  const handlePageChange = (_: React.ChangeEvent<unknown>, value: number) => {
    setCurrentPage(value);
    const params: Record<string, any> = { page: value, per_page: itemsPerPage };
    if (selectedCountry) {
      params.pais = selectedCountry;
    }
    if (selectedCity) {
      params.ciudad = selectedCity;
    }
    loadLugaresWithParams(params);
  };

  // Handler para cambio de elementos por página
  const handleItemsPerPageChange = (value: number) => {
    setItemsPerPage(value);
    setCurrentPage(1);
    const params: Record<string, any> = { page: 1, per_page: value };
    if (selectedCountry) {
      params.pais = selectedCountry;
    }
    if (selectedCity) {
      params.ciudad = selectedCity;
    }
    loadLugaresWithParams(params);
  };

  // Obtener ciudades del país seleccionado
  const availableCities = selectedCountry ? getCitiesByCountry(selectedCountry) : [];

  // Filtrar lugares basado en los filtros locales (aunque ya filtrados por backend)
  const filteredLugares = lugares;

  // Handler para expandir/contraer espacios de un lugar
  const toggleEspaciosExpansion = async (lugarId: string) => {
    const isExpanded = expandedLugares.has(lugarId);
    
    if (isExpanded) {
      setExpandedLugares(prev => {
        const newSet = new Set(prev);
        newSet.delete(lugarId);
        return newSet;
      });
    } else {
      setExpandedLugares(prev => new Set(prev).add(lugarId));
      
      // Cargar espacios si no están cargados
      if (!allLugarEspacios[lugarId]) {
        setLoadingEspacios(prev => new Set(prev).add(lugarId));
        try {
          const espacios = await loadEspaciosByLugar(lugarId);
          setAllLugarEspacios(prev => ({ ...prev, [lugarId]: espacios }));
          
          // Configurar paginación inicial para espacios
          const initialItemsPerPage = espaciosItemsPerPageOptions[0];
          setEspaciosPagination(prev => ({
            ...prev,
            [lugarId]: {
              currentPage: 1,
              itemsPerPage: initialItemsPerPage,
              totalPages: Math.ceil(espacios.length / initialItemsPerPage),
              totalCount: espacios.length
            }
          }));
          
          // Mostrar primera página
          setLugarEspacios(prev => ({
            ...prev,
            [lugarId]: espacios.slice(0, initialItemsPerPage)
          }));
        } catch (error) {
          console.error('Error cargando espacios:', error);
        } finally {
          setLoadingEspacios(prev => {
            const newSet = new Set(prev);
            newSet.delete(lugarId);
            return newSet;
          });
        }
      } else {
        // Si ya están cargados, mostrar la página actual
        const pagination = espaciosPagination[lugarId];
        if (pagination) {
          const startIndex = (pagination.currentPage - 1) * pagination.itemsPerPage;
          const endIndex = startIndex + pagination.itemsPerPage;
          const allEspacios = allLugarEspacios[lugarId] || [];
          setLugarEspacios(prev => ({
            ...prev,
            [lugarId]: allEspacios.slice(startIndex, endIndex)
          }));
        }
      }
    }
  };

  // Handler para cambio de página de espacios
  const handleEspaciosPageChange = (lugarId: string, page: number) => {
    const allEspacios = allLugarEspacios[lugarId] || [];
    const pagination = espaciosPagination[lugarId];
    if (!pagination) return;

    const startIndex = (page - 1) * pagination.itemsPerPage;
    const endIndex = startIndex + pagination.itemsPerPage;
    
    setLugarEspacios(prev => ({
      ...prev,
      [lugarId]: allEspacios.slice(startIndex, endIndex)
    }));
    
    setEspaciosPagination(prev => ({
      ...prev,
      [lugarId]: { ...pagination, currentPage: page }
    }));
  };

  // Handler para cambio de elementos por página de espacios
  const handleEspaciosItemsPerPageChange = (lugarId: string, newItemsPerPage: number) => {
    const allEspacios = allLugarEspacios[lugarId] || [];
    
    setEspaciosPagination(prev => ({
      ...prev,
      [lugarId]: {
        currentPage: 1,
        itemsPerPage: newItemsPerPage,
        totalPages: Math.ceil(allEspacios.length / newItemsPerPage),
        totalCount: allEspacios.length
      }
    }));
    
    // Mostrar primera página
    setLugarEspacios(prev => ({
      ...prev,
      [lugarId]: allEspacios.slice(0, newItemsPerPage)
    }));
  };

  // Configuración de campos de filtro
  const filterFields: FilterField[] = [
    {
      key: 'country',
      label: 'País',
      type: 'select',
      options: AMERICAN_COUNTRIES.map(country => ({
        value: country.name,
        label: country.name
      })),
      value: selectedCountry,
      onChange: handleCountryFilterChange
    },
    {
      key: 'city',
      label: 'Ciudad',
      type: 'select',
      options: availableCities.map(city => ({
        value: city,
        label: city
      })),
      value: selectedCity,
      onChange: handleCityFilterChange,
      disabled: !selectedCountry
    }
  ];

  if (!userEmail) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        No hay email de usuario configurado
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Gestionar Reservas
      </Typography>
      
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Email: <strong>{userEmail}</strong>
      </Typography>

      {/* Filtros */}
      <GenericFilters
        fields={filterFields}
        onClear={() => {
          setSelectedCountry('');
          setSelectedCity('');
          setCurrentPage(1);
          loadLugaresWithParams({ page: 1, per_page: itemsPerPage });
        }}
      />

      {/* Controles de paginación superior */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <FormControl size="small">
          <Select
            value={itemsPerPage}
            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
            displayEmpty
          >
            {itemsPerPageOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option} por página
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {paginationState && (paginationState.totalPages || 0) > 1 && (
          <Pagination
            count={paginationState.totalPages || 1}
            page={currentPage}
            onChange={handlePageChange}
            color="primary"
            size="small"
          />
        )}
      </Box>

      {/* Lista de lugares */}
      <Box sx={{ minHeight: '400px' }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : filteredLugares.length === 0 ? (
          <Alert severity="info">
            No se encontraron lugares que coincidan con los filtros seleccionados.
          </Alert>
        ) : (
          filteredLugares.map((lugar) => {
            const isExpanded = expandedLugares.has(lugar.id);
            const espacios = lugarEspacios[lugar.id] || [];
            const isLoadingEspacios = loadingEspacios.has(lugar.id);
            const pagination = espaciosPagination[lugar.id];

            return (
              <Box key={lugar.id} sx={{ mb: 2 }}>
                <LugarReservaCard
                  lugar={lugar}
                  isExpanded={isExpanded}
                  onToggle={() => toggleEspaciosExpansion(lugar.id)}
                />
                
                {isExpanded && (
                  <Box sx={{ ml: 2, mt: 2, p: 2, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                    {isLoadingEspacios ? (
                      <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                        <CircularProgress size={24} />
                      </Box>
                    ) : espacios.length === 0 ? (
                      <Typography color="text.secondary">
                        No hay espacios disponibles en este lugar.
                      </Typography>
                    ) : (
                      <>
                        {/* Controles de paginación de espacios */}
                        {pagination && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <FormControl size="small">
                              <Select
                                value={pagination.itemsPerPage}
                                onChange={(e) => handleEspaciosItemsPerPageChange(lugar.id, Number(e.target.value))}
                                displayEmpty
                              >
                                {espaciosItemsPerPageOptions.map((option) => (
                                  <MenuItem key={option} value={option}>
                                    {option} espacios
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>

                            {pagination.totalPages > 1 && (
                              <Pagination
                                count={pagination.totalPages}
                                page={pagination.currentPage}
                                onChange={(_, page) => handleEspaciosPageChange(lugar.id, page)}
                                color="primary"
                                size="small"
                              />
                            )}
                          </Box>
                        )}

                        {/* Lista de espacios */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {espacios.map((espacio) => (
                            <EspacioReservaCard
                              key={espacio.id}
                              espacio={espacio}
                              onReservar={() => onReservar(espacio)}
                            />
                          ))}
                        </Box>

                        {/* Información de espacios */}
                        {pagination && (
                          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 2 }}>
                            Página {pagination.currentPage} de {pagination.totalPages} - 
                            Mostrando {espacios.length} de {pagination.totalCount} espacios
                          </Typography>
                        )}
                      </>
                    )}
                  </Box>
                )}
              </Box>
            );
          })
        )}

        {/* Paginación inferior */}
        {paginationState && (paginationState.totalPages || 0) > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <Pagination
              count={paginationState.totalPages || 1}
              page={currentPage}
              onChange={handlePageChange}
              color="primary"
            />
          </Box>
        )}

        {/* Información de paginación */}
        {paginationState && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 1 }}>
            Página {currentPage} de {paginationState.totalPages || 1} - 
            Mostrando {filteredLugares.length} de {paginationState.totalCount || 0} lugares
          </Typography>
        )}
      </Box>
    </Box>
  );
}
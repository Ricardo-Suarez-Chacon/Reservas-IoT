import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Pagination,
  Collapse,
  IconButton,
  CircularProgress,
  Alert,
  Chip,
  Skeleton,
  TextField,
  Grid,
  Paper
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  LocationOn as LocationIcon,
  FilterList as FilterListIcon
} from '@mui/icons-material';
import type { Lugar, Espacio } from '../../types';
import { useLugares } from '../../hooks/useLugares';
import { useEspacios } from '../../hooks/useEspacios';
import EspacioReservaCard from './EspacioReservaCard';
import { getCountryNames, getCitiesByCountry } from '../../data/locations';

interface LugarEspacioViewerProps {
  onEspacioSelect?: (espacio: Espacio) => void;
  onReservar?: (espacio: Espacio) => void;
  isLoading?: boolean;
  showReservarButton?: boolean;
  title?: string;
  subtitle?: string;
  lugaresPerPage?: number;
  espaciosPerPage?: number;
}

interface LugarExpandState {
  [key: string]: {
    expanded: boolean;
    espacios: Espacio[];
    currentPage: number;
    totalPages: number;
    totalCount: number;
    loading: boolean;
  };
}

export default function LugarEspacioViewer({
  onEspacioSelect,
  onReservar,
  isLoading: externalLoading = false,
  showReservarButton = true,
  title = 'Lugares y Espacios',
  subtitle = 'Selecciona un lugar para ver sus espacios disponibles',
  lugaresPerPage = 8,
  espaciosPerPage = 3
}: LugarEspacioViewerProps) {
  // Estados principales
  const [currentLugarPage, setCurrentLugarPage] = useState(1);
  const [lugarExpandState, setLugarExpandState] = useState<LugarExpandState>({});
  const [currentLugaresPerPage, setCurrentLugaresPerPage] = useState(lugaresPerPage);
  const [currentEspaciosPerPage, setCurrentEspaciosPerPage] = useState(espaciosPerPage);
  
  // Estados de filtros
  const [paisFilter, setPaisFilter] = useState('');
  const [ciudadFilter, setCiudadFilter] = useState('');
  
  // Obtener listas de países y ciudades
  const paises = getCountryNames();
  const ciudades = paisFilter ? getCitiesByCountry(paisFilter) : [];
  
  // Hooks para datos
  const { 
    lugares, 
    loadLugaresWithParams, 
    isLoading: lugaresLoading,
    paginationState: lugaresPagination 
  } = useLugares();
  const { loadEspaciosByLugarWithPagination } = useEspacios();

  // Cargar lugares iniciales
  useEffect(() => {
    loadLugares();
  }, [currentLugarPage, paisFilter, ciudadFilter, currentLugaresPerPage]);

  const loadLugares = useCallback(async () => {
    await loadLugaresWithParams({
      page: currentLugarPage,
      per_page: currentLugaresPerPage,
      pais: paisFilter || undefined,
      ciudad: ciudadFilter || undefined
    });
  }, [currentLugarPage, currentLugaresPerPage, paisFilter, ciudadFilter, loadLugaresWithParams]);

  // Manejar cambio de página de lugares
  const handleLugarPageChange = (_event: React.ChangeEvent<unknown>, page: number) => {
    setCurrentLugarPage(page);
    // Limpiar estado de expansión al cambiar página
    setLugarExpandState({});
  };

  // Manejar expansión/colapso de lugar
  const handleLugarToggle = async (lugar: Lugar) => {
    const lugarId = lugar.id;
    const currentState = lugarExpandState[lugarId];

    if (!currentState?.expanded) {
      // Expandir: cargar espacios
      setLugarExpandState(prev => ({
        ...prev,
        [lugarId]: {
          expanded: true,
          espacios: [],
          currentPage: 1,
          totalPages: 1,
          totalCount: 0,
          loading: true
        }
      }));

      try {
        const response = await loadEspaciosByLugarWithPagination(lugarId, 1, currentEspaciosPerPage);
        
        setLugarExpandState(prev => ({
          ...prev,
          [lugarId]: {
            ...prev[lugarId],
            espacios: response.espacios,
            totalPages: response.pagination?.totalPages || 1,
            totalCount: response.pagination?.totalCount || 0,
            loading: false
          }
        }));
      } catch (error) {
        console.error('Error loading espacios:', error);
        setLugarExpandState(prev => ({
          ...prev,
          [lugarId]: {
            ...prev[lugarId],
            loading: false
          }
        }));
      }
    } else {
      // Colapsar
      setLugarExpandState(prev => ({
        ...prev,
        [lugarId]: {
          ...prev[lugarId],
          expanded: false
        }
      }));
    }
  };

  // Manejar cambio de página de espacios
  const handleEspacioPageChange = async (lugarId: string, page: number) => {
    const currentState = lugarExpandState[lugarId];
    if (!currentState) return;

    setLugarExpandState(prev => ({
      ...prev,
      [lugarId]: {
        ...prev[lugarId],
        currentPage: page,
        loading: true
      }
    }));

    try {
      const response = await loadEspaciosByLugarWithPagination(lugarId, page, currentEspaciosPerPage);
      
      setLugarExpandState(prev => ({
        ...prev,
        [lugarId]: {
          ...prev[lugarId],
          espacios: response.espacios,
          currentPage: page, // Asegurar que se actualice la página actual
          loading: false
        }
      }));
    } catch (error) {
      console.error('Error loading espacios page:', error);
      setLugarExpandState(prev => ({
        ...prev,
        [lugarId]: {
          ...prev[lugarId],
          loading: false
        }
      }));
    }
  };

  // Manejar selección de espacio
  const handleEspacioAction = useCallback((espacio: Espacio) => {
    if (onReservar && showReservarButton) {
      onReservar(espacio);
    } else if (onEspacioSelect) {
      onEspacioSelect(espacio);
    }
  }, [onReservar, onEspacioSelect, showReservarButton]);

  const isLoading = lugaresLoading || externalLoading;
  const lugares_array = Array.isArray(lugares) ? lugares : [];

  return (
    <Box sx={{ width: '100%' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600, mb: 1 }}>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>

      {/* Filtros */}
      <Paper 
        variant="outlined" 
        sx={{ 
          p: 3, 
          mb: 3,
          minWidth: '100%',
          borderLeft: '4px solid',
          borderLeftColor: 'secondary.main',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <FilterListIcon color="secondary" />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Filtros de búsqueda
          </Typography>
        </Box>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              select
              label="Pais"
              value={paisFilter}
              onChange={(e) => {
                setPaisFilter(e.target.value);
                setCiudadFilter(''); // Reset ciudad cuando cambie país
                setCurrentLugarPage(1);
              }}
              variant="outlined"
              size="small"
              SelectProps={{
                native: true,
              }}
            >
              <option value=""></option>
              {paises.map((pais) => (
                <option key={pais} value={pais}>
                  {pais}
                </option>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              select
              label="Ciudad"
              value={ciudadFilter}
              onChange={(e) => {
                setCiudadFilter(e.target.value);
                setCurrentLugarPage(1);
              }}
              variant="outlined"
              size="small"
              disabled={!paisFilter}
              SelectProps={{
                native: true,
              }}
            >
              <option value=""></option>
              {ciudades.map((ciudad) => (
                <option key={ciudad} value={ciudad}>
                  {ciudad}
                </option>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              select
              label="Lugares por página"
              value={currentLugaresPerPage}
              onChange={(e) => {
                const newSize = parseInt(e.target.value);
                setCurrentLugaresPerPage(newSize);
                setCurrentLugarPage(1); // Reset to first page
                setLugarExpandState({}); // Clear expanded states
              }}
              variant="outlined"
              size="small"
              SelectProps={{
                native: true,
              }}
            >
              <option value={5}>5</option>
              <option value={8}>8</option>
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={20}>20</option>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Loading inicial */}
      {isLoading && lugares_array.length === 0 && (
        <Box>
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Skeleton variant="text" width="40%" height={32} />
                <Skeleton variant="text" width="60%" height={20} sx={{ mt: 1 }} />
                <Skeleton variant="rectangular" height={20} sx={{ mt: 2 }} />
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* Lista de lugares */}
      {lugares_array.length > 0 && (
        <>
          {lugares_array.map((lugar) => {
            const lugarState = lugarExpandState[lugar.id];
            const isExpanded = lugarState?.expanded || false;
            
            return (
              <Card 
                key={lugar.id} 
                variant="outlined" 
                sx={{ 
                  mb: 2,
                  width: '100%',
                  minWidth: '100%',
                  borderLeft: '4px solid',
                  borderLeftColor: 'primary.main',
                  '&:hover': {
                    backgroundColor: 'action.hover'
                  }
                }}
              >
                <CardContent sx={{ pb: 2 }}>
                  {/* Header del lugar */}
                  <Box 
                    sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      cursor: 'pointer'
                    }}
                    onClick={() => handleLugarToggle(lugar)}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LocationIcon color="primary" />
                        <Typography variant="h6" component="h3" sx={{ fontWeight: 600 }}>
                          {lugar.nombre}
                        </Typography>
                      </Box>

                      {lugar.pais && (
                        <Chip 
                          label={lugar.pais} 
                          size="small" 
                          variant="outlined"
                          color="primary"
                        />
                      )}
                    </Box>

                    <IconButton size="small">
                      {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                    </IconButton>
                  </Box>

                  {/* Información adicional del lugar */}
                  {lugar.ubicacion?.direccion && (
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      sx={{ mt: 1, ml: 4 }}
                    >
                      {lugar.ubicacion.direccion}
                    </Typography>
                  )}

                  {lugar.ciudad && lugar.pais && (
                    <Typography 
                      variant="body2" 
                      color="text.secondary" 
                      sx={{ mt: 1, ml: 4 }}
                    >
                      {lugar.ciudad}, {lugar.pais}
                    </Typography>
                  )}

                  {/* Espacios del lugar (colapsable) */}
                  <Collapse in={isExpanded} timeout="auto">
                    <Box sx={{ mt: 2, ml: 2, mr: 8 }}>
                      {lugarState?.loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                          <CircularProgress size={24} />
                        </Box>
                      ) : lugarState?.espacios?.length > 0 ? (
                        <>
                          {/* Lista de espacios */}
                          {lugarState.espacios.map((espacio) => (
                            <EspacioReservaCard
                              key={espacio.id}
                              espacio={espacio}
                              onReservar={handleEspacioAction}
                              isLoading={isLoading}
                            />
                          ))}

                          {/* Paginación de espacios */}
                          {lugarState.totalPages > 1 && (
                            <Box sx={{ 
                              display: 'flex', 
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mt: 2,
                              mb: 1,
                              ml: 4,
                              mr: -2,
                              p: 2,
                              backgroundColor: 'action.hover',
                              borderRadius: 2,
                              border: '2px solid',
                              borderColor: 'grey.600'
                            }}>
                              <TextField
                                select
                                label="Espacios por página"
                                value={currentEspaciosPerPage}
                                onChange={(e) => {
                                  const newSize = parseInt(e.target.value);
                                  setCurrentEspaciosPerPage(newSize);
                                  setLugarExpandState({}); // Clear expanded states to apply new size
                                }}
                                variant="outlined"
                                size="small"
                                sx={{ minWidth: '120px' }}
                                SelectProps={{
                                  native: true,
                                }}
                              >
                                <option value={2}>2</option>
                                <option value={3}>3</option>
                                <option value={5}>5</option>
                                <option value={8}>8</option>
                                <option value={10}>10</option>
                              </TextField>
                              
                              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                  Página {lugarState.currentPage} de {lugarState.totalPages} • {lugarState.totalCount} espacios
                                </Typography>
                                <Pagination
                                  count={lugarState.totalPages}
                                  page={lugarState.currentPage}
                                  onChange={(_, page) => handleEspacioPageChange(lugar.id, page)}
                                  color="secondary"
                                  size="medium"
                                  showFirstButton
                                  showLastButton
                                />
                              </Box>
                              
                              <Box sx={{ minWidth: '120px' }} /> {/* Espaciador para mantener centrado */}
                            </Box>
                          )}

                          {/* Info de espacios */}
                          <Typography 
                            variant="caption" 
                            color="text.secondary"
                            sx={{ display: 'block', textAlign: 'center', mt: 1 }}
                          >
                            {lugarState.totalCount} espacios en total 
                            {lugarState.totalPages > 1 && (
                              <span style={{ color: 'inherit', fontWeight: 'normal' }}>
                                {' '}• {lugarState.totalPages} páginas disponibles
                              </span>
                            )}
                          </Typography>
                        </>
                      ) : (
                        <Alert severity="info" sx={{ ml: 3 }}>
                          No hay espacios disponibles en este lugar
                        </Alert>
                      )}
                    </Box>
                  </Collapse>
                </CardContent>
              </Card>
            );
          })}

          {/* Paginación de lugares */}
          {lugaresPagination.totalPages && lugaresPagination.totalPages > 1 && (
            <Paper 
              variant="outlined" 
              sx={{ 
                display: 'flex', 
                justifyContent: 'center', 
                mt: 3, 
                p: 2,
                minWidth: '100%',
                borderLeft: '4px solid',
                borderLeftColor: 'primary.main'
              }}
            >
              <Pagination
                count={lugaresPagination.totalPages}
                page={currentLugarPage}
                onChange={handleLugarPageChange}
                color="primary"
                size="large"
                showFirstButton
                showLastButton
              />
            </Paper>
          )}

          {/* Info de lugares */}
          {lugaresPagination.totalCount !== undefined && (
            <Typography 
              variant="caption" 
              color="text.secondary"
              sx={{ display: 'block', textAlign: 'center', mt: 2 }}
            >
              {lugaresPagination.totalCount} lugares en total
            </Typography>
          )}
        </>
      )}

      {/* Estado vacío */}
      {!isLoading && lugares_array.length === 0 && (
        <Alert severity="info">
          No se encontraron lugares disponibles
        </Alert>
      )}
    </Box>
  );
}
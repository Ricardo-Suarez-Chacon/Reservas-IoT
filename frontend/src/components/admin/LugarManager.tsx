import { useEffect, useState, useMemo, useCallback } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Tooltip from '@mui/material/Tooltip';
import { Add as AddIcon, ExpandMore as ExpandMoreIcon, ExpandLess as ExpandLessIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import GenericFilters from '../common/GenericFilters';
import GenericFormDialog from '../common/GenericFormDialog';
import ConfirmDialog from '../common/ConfirmDialog';
import type { FilterField } from '../common/GenericFilters';
import type { FormField } from '../common/GenericFormDialog';
import { useLugaresGeneric } from '../../hooks/useLugaresGeneric';
import { useEspacios } from '../../hooks/useEspacios';
import { AMERICAN_COUNTRIES, getCitiesByCountry } from '../../data/locations';
import { TIPOS_EDIFICACION } from '../../types';
import EspacioCard from './EspacioCard';
import EspacioFormDialog from './EspacioFormDialog';
import type { Lugar, CreateLugarRequest, Espacio, CreateEspacioRequest } from '../../types';

export default function LugarManager() {
  const { 
    lugares, 
    isLoading, 
    paginationState,
    loadLugaresWithParams,
    createLugar, 
    updateLugar, 
    deleteLugar 
  } = useLugaresGeneric();
  
  const { loadEspaciosByLugar, createEspacio, updateEspacio, deleteEspacio } = useEspacios();
  
  // Estados para filtros
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Opciones de elementos por página
  const itemsPerPageOptions = [5, 10, 20, 50];
  
  // Estados para diálogos
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLugar, setEditingLugar] = useState<Lugar | undefined>(undefined);
  const [formSelectedCountry, setFormSelectedCountry] = useState<string>('');
  
  // Estados para diálogo de confirmación
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [lugarToDelete, setLugarToDelete] = useState<Lugar | null>(null);
  const [confirmEspacioDialogOpen, setConfirmEspacioDialogOpen] = useState(false);
  const [espacioToDelete, setEspacioToDelete] = useState<Espacio | null>(null);
  
  // Estados para espacios
  const [espacioDialogOpen, setEspacioDialogOpen] = useState(false);
  const [creatingEspacioForLugar, setCreatingEspacioForLugar] = useState<string | null>(null);
  const [editingEspacio, setEditingEspacio] = useState<Espacio | null>(null);
  const [expandedLugares, setExpandedLugares] = useState<Set<string>>(new Set());
  const [lugarEspacios, setLugarEspacios] = useState<Record<string, Espacio[]>>({});
  const [loadingEspacios, setLoadingEspacios] = useState<Set<string>>(new Set());
  
  // Estados para paginación de espacios
  const [espaciosPagination, setEspaciosPagination] = useState<Record<string, {
    currentPage: number;
    itemsPerPage: number;
    totalPages: number;
    totalCount: number;
  }>>({});
  
  const espaciosItemsPerPageOptions = [3, 5, 10, 15];
  
  // Cargar lugares al montar el componente (solo una vez)
  useEffect(() => {
    loadLugaresWithParams({ page: 1, per_page: itemsPerPage });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // TODO: Función debounced para cargar lugares (útil para filtros de texto futuros)
  // const debouncedLoadLugares = useDebounce((params: Record<string, any>) => {
  //   loadLugaresWithParams(params);
  // }, 300);

  // Handler para cambio de país con carga reactiva
  const handleCountryFilterChange = useCallback((value: string) => {
    setSelectedCountry(value);
    setSelectedCity('');
    setCurrentPage(1); // Reset a página 1 cuando cambia el filtro
    
    // Para filtros de dropdown, carga inmediata (sin debounce)
    const params: Record<string, any> = { page: 1, per_page: itemsPerPage };
    if (value) {
      params.pais = value;
    }
    loadLugaresWithParams(params);
  }, [itemsPerPage, loadLugaresWithParams]);

  // Handler para cambio de ciudad con carga reactiva
  const handleCityFilterChange = useCallback((value: string) => {
    setSelectedCity(value);
    setCurrentPage(1); // Reset a página 1 cuando cambia el filtro
    
    // Para filtros de dropdown, carga inmediata (sin debounce)
    const params: Record<string, any> = { page: 1, per_page: itemsPerPage };
    if (selectedCountry) params.pais = selectedCountry;
    if (value) params.ciudad = value;
    
    loadLugaresWithParams(params);
  }, [selectedCountry, itemsPerPage, loadLugaresWithParams]);

  // Handler para cambio de página
  const handlePageChange = useCallback((_: unknown, page: number) => {
    setCurrentPage(page);
    
    const params: Record<string, any> = { page, per_page: itemsPerPage };
    if (selectedCountry) params.pais = selectedCountry;
    if (selectedCity) params.ciudad = selectedCity;
    
    loadLugaresWithParams(params);
  }, [selectedCountry, selectedCity, itemsPerPage, loadLugaresWithParams]);

  // Handler para cambio de elementos por página
  const handleItemsPerPageChange = useCallback((newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset a página 1 cuando cambia el tamaño
    
    const params: Record<string, any> = { page: 1, per_page: newItemsPerPage };
    if (selectedCountry) params.pais = selectedCountry;
    if (selectedCity) params.ciudad = selectedCity;
    
    loadLugaresWithParams(params);
  }, [selectedCountry, selectedCity, loadLugaresWithParams]);

  // Configuración de filtros
  const filterFields: FilterField[] = useMemo(() => [
    {
      key: 'pais',
      label: 'País',
      type: 'select',
      options: AMERICAN_COUNTRIES.map(country => country.name),
      value: selectedCountry,
      onChange: handleCountryFilterChange
    },
    {
      key: 'ciudad',
      label: 'Ciudad',
      type: 'select',
      options: selectedCountry ? getCitiesByCountry(selectedCountry) : [],
      value: selectedCity,
      onChange: handleCityFilterChange,
      disabled: !selectedCountry,
      placeholder: selectedCountry ? 'Selecciona una ciudad' : 'Primero selecciona un país'
    }
  ], [selectedCountry, selectedCity, handleCountryFilterChange, handleCityFilterChange]);

  // Los lugares ya vienen filtrados del backend
  const filteredLugares = lugares;

  // Función para cambiar página de espacios
  const handleEspaciosPageChange = useCallback((lugarId: string, newPage: number) => {
    const pagination = espaciosPagination[lugarId];
    if (pagination) {
      loadEspaciosForLugar(lugarId, newPage, pagination.itemsPerPage);
    }
  }, [espaciosPagination]);

  // Función para cambiar items por página de espacios
  const handleEspaciosItemsPerPageChange = useCallback((lugarId: string, newItemsPerPage: number) => {
    loadEspaciosForLugar(lugarId, 1, newItemsPerPage);
  }, []);

  // Función para cargar espacios con paginación
  const loadEspaciosForLugar = useCallback(async (lugarId: string, page: number = 1, perPage: number = 5) => {
    setLoadingEspacios(prev => new Set([...prev, lugarId]));
    try {
      // Por ahora usamos la función existente sin paginación
      // TODO: Implementar paginación en el backend para espacios
      const espaciosAll = await loadEspaciosByLugar(lugarId);
      
      // Simular paginación del lado del cliente por ahora
      const startIndex = (page - 1) * perPage;
      const endIndex = startIndex + perPage;
      const espacios = espaciosAll.slice(startIndex, endIndex);
      const totalCount = espaciosAll.length;
      const totalPages = Math.ceil(totalCount / perPage);
      
      setLugarEspacios(prev => ({ ...prev, [lugarId]: espacios }));
      setEspaciosPagination(prev => ({
        ...prev,
        [lugarId]: {
          currentPage: page,
          itemsPerPage: perPage,
          totalPages,
          totalCount
        }
      }));
    } catch (error) {
      console.error('Error loading espacios:', error);
    } finally {
      setLoadingEspacios(prev => {
        const newSet = new Set(prev);
        newSet.delete(lugarId);
        return newSet;
      });
    }
  }, [loadEspaciosByLugar]);

  // Manejar expansión de lugares para ver espacios
  const handleToggleLugar = useCallback(async (lugarId: string) => {
    const newExpanded = new Set(expandedLugares);
    
    if (newExpanded.has(lugarId)) {
      newExpanded.delete(lugarId);
      setExpandedLugares(newExpanded);
    } else {
      newExpanded.add(lugarId);
      setExpandedLugares(newExpanded);
      
      if (!lugarEspacios[lugarId]) {
        // Usar la función de carga con paginación
        const defaultItemsPerPage = espaciosItemsPerPageOptions[0]; // 3
        await loadEspaciosForLugar(lugarId, 1, defaultItemsPerPage);
      }
    }
  }, [expandedLugares, lugarEspacios, loadEspaciosForLugar, espaciosItemsPerPageOptions]);

  // Callback para manejar cambio de país
  const handleCountryChange = useCallback((value: string) => {
    setFormSelectedCountry(value);
    return { pais: value, ciudad: '' };
  }, []);

  // Memoizar opciones de países para evitar recreación
  const countryOptions = useMemo(() => 
    AMERICAN_COUNTRIES.map(country => country.name), 
    []
  );

  // Memoizar opciones de ciudades
  const cityOptions = useMemo(() => 
    formSelectedCountry ? getCitiesByCountry(formSelectedCountry) : [], 
    [formSelectedCountry]
  );

  // Configuración del formulario para lugares
  const formFields: FormField<CreateLugarRequest>[] = useMemo(() => [
    {
      key: 'nombre',
      label: 'Nombre del Lugar',
      type: 'text',
      required: true,
      maxLength: 100,
      helperText: '1-100 caracteres'
    },
    {
      key: 'sucursalId',
      label: 'ID de Sucursal',
      type: 'text',
      required: false,
      maxLength: 50,
      helperText: 'Identificador único de la sucursal (opcional)'
    },
    {
      key: 'pais',
      label: 'País',
      type: 'autocomplete',
      required: true,
      options: countryOptions,
      freeSolo: false,
      onChangeCallback: handleCountryChange
    },
    {
      key: 'ciudad',
      label: 'Ciudad',
      type: 'autocomplete',
      required: true,
      options: cityOptions,
      freeSolo: true,
      disabled: !formSelectedCountry,
      helperText: formSelectedCountry ? 'Selecciona o escribe una ciudad' : 'Primero selecciona un país'
    },
    {
      key: 'tipoEdificacion',
      label: 'Tipo de Edificación',
      type: 'select',
      required: false,
      options: [...TIPOS_EDIFICACION]
    }
  ], [countryOptions, cityOptions, formSelectedCountry, handleCountryChange]);

  // Memoizar initialData para evitar recreación constante
  const initialData = useMemo(() => {
    if (editingLugar) {
      return {
        nombre: editingLugar.nombre,
        sucursalId: editingLugar.sucursalId || '',
        pais: editingLugar.pais,
        ciudad: editingLugar.ciudad,
        tipoEdificacion: editingLugar.tipoEdificacion
      };
    }
    return {};
  }, [editingLugar]);

  // Handlers para lugares
  const handleCreateLugar = useCallback(async (data: CreateLugarRequest) => {
    try {
      await createLugar(data);
      setFormSelectedCountry('');
      setDialogOpen(false);
    } catch (error) {
      console.error('Error al crear lugar:', error);
      throw error;
    }
  }, [createLugar]);

  const handleCloseLugarDialog = useCallback(() => {
    setDialogOpen(false);
    setEditingLugar(undefined);
    setFormSelectedCountry('');
  }, []);

  const handleEditLugar = useCallback((lugar: Lugar) => {
    setEditingLugar(lugar);
    setFormSelectedCountry(lugar.pais || '');
    setDialogOpen(true);
  }, []);

  const handleUpdateLugar = useCallback(async (data: CreateLugarRequest) => {
    if (!editingLugar) return;
    
    try {
      await updateLugar(editingLugar.id, data);
      setEditingLugar(undefined);
      setFormSelectedCountry('');
      setDialogOpen(false);
    } catch (error) {
      console.error('Error al actualizar lugar:', error);
      throw error;
    }
  }, [editingLugar, updateLugar]);

  const handleDeleteLugar = useCallback((lugar: Lugar) => {
    setLugarToDelete(lugar);
    setConfirmDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!lugarToDelete) return;
    
    try {
      await deleteLugar(lugarToDelete.id);
    } catch (error) {
      console.error('Error al eliminar lugar:', error);
    } finally {
      setLugarToDelete(null);
      setConfirmDialogOpen(false);
    }
  }, [lugarToDelete, deleteLugar]);

  const handleCancelDelete = useCallback(() => {
    setLugarToDelete(null);
    setConfirmDialogOpen(false);
  }, []);

  // Handlers para espacios
  const handleCreateEspacio = useCallback((lugarId: string) => {
    setCreatingEspacioForLugar(lugarId);
    setEspacioDialogOpen(true);
  }, []);

  const handleEditEspacio = useCallback((espacio: Espacio) => {
    setEditingEspacio(espacio);
    setEspacioDialogOpen(true);
  }, []);

  const handleEspacioSubmit = useCallback(async (data: CreateEspacioRequest) => {
    try {
      if (editingEspacio) {
        await updateEspacio(editingEspacio.id, data);
      } else if (creatingEspacioForLugar) {
        await createEspacio({ ...data, lugarId: creatingEspacioForLugar });
      }
      
      // Recargar espacios del lugar afectado con paginación actual
      const lugarId = editingEspacio?.lugarId || creatingEspacioForLugar;
      if (lugarId) {
        const pagination = espaciosPagination[lugarId];
        if (pagination) {
          await loadEspaciosForLugar(lugarId, pagination.currentPage, pagination.itemsPerPage);
        } else {
          await loadEspaciosForLugar(lugarId, 1, espaciosItemsPerPageOptions[0]);
        }
      }
      
      setEspacioDialogOpen(false);
      setEditingEspacio(null);
      setCreatingEspacioForLugar(null);
    } catch (error) {
      console.error('Error al guardar espacio:', error);
      throw error;
    }
  }, [editingEspacio, creatingEspacioForLugar, updateEspacio, createEspacio, loadEspaciosForLugar, espaciosPagination, espaciosItemsPerPageOptions]);

  const handleDeleteEspacio = useCallback((espacio: Espacio) => {
    setEspacioToDelete(espacio);
    setConfirmEspacioDialogOpen(true);
  }, []);

  const handleConfirmDeleteEspacio = useCallback(async () => {
    if (!espacioToDelete) return;
    
    try {
      await deleteEspacio(espacioToDelete.id);
      
      // Recargar espacios del lugar con paginación actual
      const pagination = espaciosPagination[espacioToDelete.lugarId];
      if (pagination) {
        await loadEspaciosForLugar(espacioToDelete.lugarId, pagination.currentPage, pagination.itemsPerPage);
      } else {
        await loadEspaciosForLugar(espacioToDelete.lugarId, 1, espaciosItemsPerPageOptions[0]);
      }
    } catch (error) {
      console.error('Error al eliminar espacio:', error);
    } finally {
      setEspacioToDelete(null);
      setConfirmEspacioDialogOpen(false);
    }
  }, [espacioToDelete, deleteEspacio, loadEspaciosForLugar, espaciosPagination, espaciosItemsPerPageOptions]);

  const handleCancelDeleteEspacio = useCallback(() => {
    setEspacioToDelete(null);
    setConfirmEspacioDialogOpen(false);
  }, []);



  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ width: '900px', mx: 'auto', minHeight: '100vh', p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
          Gestión de Lugares
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setDialogOpen(true)}
          size="large"
        >
          Crear Lugar
        </Button>
      </Box>

      <Box sx={{ mb: 3 }}>
        <GenericFilters
          fields={filterFields}
          onClear={() => {
            setSelectedCountry('');
            setSelectedCity('');
          }}
        />
      </Box>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
          <Typography variant="body1" sx={{ ml: 2 }}>
            Cargando lugares...
          </Typography>
        </Box>
      ) : filteredLugares.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          {lugares.length === 0 
            ? 'No hay lugares creados. ¡Crea el primero!' 
            : 'No se encontraron lugares con los filtros aplicados.'
          }
        </Typography>
      ) : (
        <Box>
          {filteredLugares.map((lugar: Lugar) => {
            const isExpanded = expandedLugares.has(lugar.id);
            const espacios = lugarEspacios[lugar.id] || [];
            const isLoadingEspacios = loadingEspacios.has(lugar.id);

            return (
              <Card key={lugar.id} sx={{ mb: 2, boxShadow: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" component="h3" sx={{ fontWeight: 600, mb: 0.5 }}>
                        {lugar.nombre}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        📍 {lugar.pais}{lugar.ciudad ? `, ${lugar.ciudad}` : ''}
                      </Typography>
                      {lugar.tipoEdificacion && (
                        <Typography variant="body2" color="primary">
                          🏢 {lugar.tipoEdificacion}
                        </Typography>
                      )}
                      {lugar.sucursalId && (
                        <Typography variant="body2" color="text.secondary">
                          🏪 Sucursal: {lugar.sucursalId}
                        </Typography>
                      )}
                    </Box>
                    
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="Editar lugar">
                        <IconButton
                          size="small"
                          onClick={() => handleEditLugar(lugar)}
                          color="primary"
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Eliminar lugar">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteLugar(lugar)}
                          color="error"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
                          Espacios
                        </Typography>
                        <Tooltip title={isExpanded ? "Ocultar espacios" : "Desplegar espacios"}>
                          <IconButton
                            onClick={() => handleToggleLugar(lugar.id)}
                            size="small"
                          >
                            {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </Box>

                  {isExpanded && (
                    <>
                      <Divider sx={{ my: 2 }} />
                      <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                          <Typography variant="h6" component="h4">
                            Espacios ({espaciosPagination[lugar.id]?.totalCount || espacios.length})
                          </Typography>
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<AddIcon />}
                            onClick={() => handleCreateEspacio(lugar.id)}
                          >
                            Nuevo Espacio
                          </Button>
                        </Box>

                        {isLoadingEspacios ? (
                          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                            <CircularProgress size={24} />
                          </Box>
                        ) : espacios.length === 0 ? (
                          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                            No hay espacios creados para este lugar
                          </Typography>
                        ) : (
                          <>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                              {espacios.map(espacio => (
                                <EspacioCard
                                  key={espacio.id}
                                  espacio={espacio}
                                  onEdit={() => handleEditEspacio(espacio)}
                                  onDelete={() => handleDeleteEspacio(espacio)}
                                />
                              ))}
                            </Box>

                            {/* Controles de paginación para espacios */}
                            {espaciosPagination[lugar.id] && espaciosPagination[lugar.id].totalPages > 1 && (
                              <Box sx={{ 
                                display: 'flex', 
                                flexDirection: { xs: 'column', sm: 'row' },
                                justifyContent: 'space-between', 
                                alignItems: 'center', 
                                mt: 2, 
                                mb: 1,
                                gap: 1,
                                pt: 1,
                                borderTop: '1px solid',
                                borderTopColor: 'divider'
                              }}>
                                {/* Selector de elementos por página para espacios */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                                    Espacios por página:
                                  </Typography>
                                  <FormControl size="small" sx={{ minWidth: 60 }}>
                                    <Select
                                      value={espaciosPagination[lugar.id].itemsPerPage}
                                      onChange={(e) => handleEspaciosItemsPerPageChange(lugar.id, Number(e.target.value))}
                                      displayEmpty
                                      sx={{ fontSize: '0.75rem' }}
                                    >
                                      {espaciosItemsPerPageOptions.map(option => (
                                        <MenuItem key={option} value={option} sx={{ fontSize: '0.75rem' }}>
                                          {option}
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                </Box>

                                {/* Paginación para espacios */}
                                <Pagination
                                  count={espaciosPagination[lugar.id].totalPages}
                                  page={espaciosPagination[lugar.id].currentPage}
                                  onChange={(_, newPage) => handleEspaciosPageChange(lugar.id, newPage)}
                                  size="small"
                                  color="secondary"
                                  sx={{
                                    '& .MuiPagination-ul': {
                                      flexWrap: 'wrap',
                                      justifyContent: 'center'
                                    }
                                  }}
                                />
                              </Box>
                            )}

                            {/* Información de paginación para espacios */}
                            {espaciosPagination[lugar.id] && (
                              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mt: 0.5, fontSize: '0.7rem' }}>
                                Página {espaciosPagination[lugar.id].currentPage} de {espaciosPagination[lugar.id].totalPages} - 
                                Mostrando {espacios.length} de {espaciosPagination[lugar.id].totalCount} espacios
                              </Typography>
                            )}
                          </>
                        )}
                      </Box>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
          
          {/* Controles de paginación */}
          {paginationState && paginationState.totalPages && paginationState.totalPages > 1 && (
            <Box sx={{ 
              display: 'flex', 
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between', 
              alignItems: 'center', 
              mt: 3, 
              mb: 2,
              gap: 2
            }}>
              {/* Selector de elementos por página */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Elementos por página:
                </Typography>
                <FormControl size="small" sx={{ minWidth: 80 }}>
                  <Select
                    value={itemsPerPage}
                    onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                    displayEmpty
                  >
                    {itemsPerPageOptions.map(option => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              {/* Paginación */}
              <Pagination
                count={paginationState.totalPages}
                page={currentPage}
                onChange={handlePageChange}
                color="primary"
                showFirstButton
                showLastButton
                sx={{
                  '& .MuiPagination-ul': {
                    flexWrap: 'wrap',
                    justifyContent: 'center'
                  }
                }}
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
      )}
      
      {/* Diálogo para crear/editar lugares */}
      <GenericFormDialog
        key={editingLugar ? `edit-${editingLugar.id}` : 'create'}
        open={dialogOpen}
        onClose={handleCloseLugarDialog}
        onSubmit={editingLugar ? handleUpdateLugar : handleCreateLugar}
        title={editingLugar ? 'Editar Lugar' : 'Crear Nuevo Lugar'}
        fields={formFields}
        initialData={initialData}
        isLoading={isLoading}
      />

      {/* Diálogo para crear/editar espacios */}
      <EspacioFormDialog
        open={espacioDialogOpen}
        onClose={() => {
          setEspacioDialogOpen(false);
          setEditingEspacio(null);
          setCreatingEspacioForLugar(null);
        }}
        onSubmit={handleEspacioSubmit}
        lugarId={creatingEspacioForLugar || editingEspacio?.lugarId || ''}
        lugarNombre={creatingEspacioForLugar ? 
          lugares.find(l => l.id === creatingEspacioForLugar)?.nombre || '' : 
          editingEspacio ? lugares.find(l => l.id === editingEspacio.lugarId)?.nombre || '' : ''
        }
        espacio={editingEspacio || undefined}
        isLoading={false}
      />

      {/* Diálogo de confirmación para eliminar lugar */}
      <ConfirmDialog
        open={confirmDialogOpen}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Eliminar Lugar"
        message={
          lugarToDelete 
            ? `¿Estás seguro de que quieres eliminar "${lugarToDelete.nombre}" con todos sus espacios?`
            : ''
        }
        confirmText="Eliminar"
        cancelText="Cancelar"
        severity="error"
      />

      {/* Diálogo de confirmación para eliminar espacio */}
      <ConfirmDialog
        open={confirmEspacioDialogOpen}
        onClose={handleCancelDeleteEspacio}
        onConfirm={handleConfirmDeleteEspacio}
        title="Eliminar Espacio"
        message={
          espacioToDelete 
            ? `¿Estás seguro de que quieres eliminar el espacio "${espacioToDelete.nombre}"?`
            : ''
        }
        confirmText="Eliminar"
        cancelText="Cancelar"
        severity="error"
      />
      </Box>
    </Box>
  );
}

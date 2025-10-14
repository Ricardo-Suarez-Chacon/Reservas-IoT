import { 
  Typography, 
  Paper, 
  Box, 
  Tabs, 
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  Button,
  Pagination,
  TextField,
  Grid,
  InputAdornment,
  MenuItem
} from '@mui/material';
import { Search, Clear } from '@mui/icons-material';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/es';
import { useState } from 'react';
import Layout from '../components/shared/Layout';
import LugarManager from '../components/admin/LugarManager';
import ReservasTable from '../components/user/ReservasTable';
import IoTDashboard from '../components/admin/IoTDashboard';
import ReservaDialog from '../components/user/ReservaDialog';
import { useQuery } from '@tanstack/react-query';
import { reservasService } from '../services/api';
import { AMERICAN_COUNTRIES } from '../data/locations';
import { extractErrorMessage } from '../utils/errorHandling';
import { useRecoilState } from 'recoil';
import { reservasPaginationAtom } from '../state/atoms';
import type { Reserva, CreateReservaRequest } from '../types';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div hidden={value !== index}>
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

// Configurar dayjs
dayjs.extend(utc);
dayjs.locale('es');

export default function AdminPage() {
  const [tabValue, setTabValue] = useState(0);
  
  // Estado de paginación de reservas
  const [paginationState, setPaginationState] = useRecoilState(reservasPaginationAtom);

  // Estados para filtros (deben declararse antes de usarse en useQuery)
  const [emailFilter, setEmailFilter] = useState('');
  const [paisFilter, setPaisFilter] = useState('');
  const [ciudadFilter, setCiudadFilter] = useState('');

  // Estados para gestión de reservas
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [reservaToView, setReservaToView] = useState<Reserva | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [reservaToEdit, setReservaToEdit] = useState<Reserva | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [serverError, setServerError] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reservaToDelete, setReservaToDelete] = useState<Reserva | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Usar React Query con filtros del backend
  const { 
    data: reservasData, 
    isLoading: isLoadingReservas,
    refetch: refetchReservas
  } = useQuery({
    queryKey: ['admin-reservas', paginationState, emailFilter, paisFilter, ciudadFilter],
    queryFn: () => {
      const params: any = {
        page: paginationState.currentPage,
        per_page: paginationState.perPage
      };
      
      // Agregar filtros solo si tienen valor
      if (emailFilter) params.email = emailFilter;
      if (paisFilter) params.pais = paisFilter; // Para cuando esté implementado
      if (ciudadFilter) params.ciudad = ciudadFilter; // Para cuando esté implementado
      
      console.log('AdminPage - Llamando reservas con filtros:', params);
      return reservasService.getAll(params);
    },
    staleTime: 30 * 1000, // 30 segundos para filtros más responsivos
  });

  const allReservas = reservasData?.data || [];
  const totalItems = reservasData?.total || 0;
  const totalPages = reservasData?.last_page || 1;

  // Usar datos estáticos para países y ciudades (igual que en LugarManager)
  const paisesUnicos = AMERICAN_COUNTRIES.map(country => country.name).sort();
  
  // Filtrar ciudades por país seleccionado
  const ciudadesDisponibles = paisFilter 
    ? AMERICAN_COUNTRIES.find(country => country.name === paisFilter)?.cities || []
    : AMERICAN_COUNTRIES.flatMap(country => country.cities);
    
  const ciudadesUnicas = ciudadesDisponibles.sort();

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    // Cargar reservas cuando se abre la pestaña de reservas
    if (newValue === 1) {
      refetchReservas();
    }
  };

  // Manejar cambio de página en reservas
  const handleReservasPageChange = (_event: React.ChangeEvent<unknown>, page: number) => {
    setPaginationState(prev => ({
      ...prev,
      currentPage: page
    }));
  };

  // Manejar cambio de elementos por página
  const handlePerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newPerPage = parseInt(event.target.value);
    setPaginationState(prev => ({
      ...prev,
      perPage: newPerPage,
      currentPage: 1 // Reset to first page
    }));
  };

  // Limpiar todos los filtros
  const handleClearFilters = () => {
    setEmailFilter('');
    setPaisFilter('');
    setCiudadFilter('');
    setPaginationState(prev => ({
      ...prev,
      currentPage: 1 // Reset to first page
    }));
  };

  // Manejar ver reserva
  const handleViewReserva = (reserva: Reserva) => {
    setReservaToView(reserva);
    setViewDialogOpen(true);
  };

  // Manejar editar reserva
  const handleEditReserva = (reserva: Reserva) => {
    setReservaToEdit(reserva);
    setEditDialogOpen(true);
    setServerError('');
  };

  // Manejar actualizar reserva
  const handleUpdateReserva = async (data: CreateReservaRequest) => {
    if (!reservaToEdit) return;

    setIsUpdating(true);
    setServerError('');
    
    try {
      await reservasService.update(reservaToEdit.id, {
        espacioId: data.espacioId,
        fechaInicio: data.fechaInicio,
        fechaFin: data.fechaFin,
        notas: data.notas,
        emailCliente: data.emailCliente
      });
      
      setEditDialogOpen(false);
      setReservaToEdit(null);
      refetchReservas(); // Recargar la lista
    } catch (error) {
      console.error('Error al actualizar reserva:', error);
      const errorMessage = extractErrorMessage(error);
      setServerError(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  };

  // Manejar eliminar reserva
  const handleDeleteReserva = (reserva: Reserva) => {
    setReservaToDelete(reserva);
    setDeleteConfirmOpen(true);
  };

  // Confirmar eliminación de reserva
  const confirmDeleteReserva = async () => {
    if (!reservaToDelete) return;
    
    setIsDeleting(true);
    try {
      // Usar el endpoint correcto de cancelación
      await reservasService.cancel(reservaToDelete.id);
      setDeleteConfirmOpen(false);
      setReservaToDelete(null);
      refetchReservas(); // Recargar la lista
    } catch (error) {
      console.error('Error al cancelar reserva:', error);
      alert('Error al cancelar la reserva. Intenta nuevamente.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Layout title="Reservas IoT - Administrador">
      <Box sx={{ width: '1000px', mx: 'auto', px: { xs: 2, sm: 3 } }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Panel de Administración
        </Typography>

        <Paper elevation={3} sx={{ mt: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Lugares" />
            <Tab label="Reservas" />
            <Tab label="Dashboard IoT" />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            <LugarManager />
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Typography variant="h6" gutterBottom>
              Gestión de Reservas
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Administra todas las reservas del sistema
            </Typography>

            {/* Filtros */}
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
                Filtros de búsqueda
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    label="Email"
                    value={emailFilter}
                    onChange={(e) => {
                      setEmailFilter(e.target.value);
                      setPaginationState(prev => ({ ...prev, currentPage: 1 }));
                    }}
                    fullWidth
                    size="small"
                    placeholder="Buscar por email..."
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    select
                    label="País"
                    value={paisFilter}
                    onChange={(e) => {
                      const newPais = e.target.value as string;
                      setPaisFilter(newPais);
                      // Resetear ciudad cuando cambie el país
                      setCiudadFilter('');
                      setPaginationState(prev => ({ ...prev, currentPage: 1 }));
                    }}
                    fullWidth
                    size="small"
                  >
                    <MenuItem value="">Todos los países</MenuItem>
                    {paisesUnicos.map((pais: string) => (
                      <MenuItem key={pais} value={pais}>
                        {pais}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    select
                    label="Ciudad"
                    value={ciudadFilter}
                    onChange={(e) => {
                      setCiudadFilter(e.target.value as string);
                      setPaginationState(prev => ({ ...prev, currentPage: 1 }));
                    }}
                    fullWidth
                    size="small"
                  >
                    <MenuItem value="">Todas las ciudades</MenuItem>
                    {ciudadesUnicas.map((ciudad: string) => (
                      <MenuItem key={ciudad} value={ciudad}>
                        {ciudad}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Button
                    variant="outlined"
                    onClick={handleClearFilters}
                    startIcon={<Clear />}
                    fullWidth
                    disabled={!emailFilter && !paisFilter && !ciudadFilter}
                  >
                    Limpiar filtros
                  </Button>
                </Grid>
              </Grid>
            </Paper>
            
            {!isLoadingReservas && allReservas.length === 0 ? (
              <Box sx={{ 
                textAlign: 'center', 
                py: 6,
                backgroundColor: 'grey.50',
                borderRadius: 2,
                border: '2px dashed',
                borderColor: 'grey.300'
              }}>
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  {totalItems === 0 
                    ? 'No hay reservas en el sistema'
                    : 'No se encontraron reservas que coincidan con los filtros'
                  }
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {totalItems === 0 
                    ? 'Las reservas aparecerán aquí cuando los usuarios comiencen a hacer reservas'
                    : 'Intenta modificar los criterios de búsqueda'
                  }
                </Typography>
              </Box>
            ) : (
              <>
                <ReservasTable
                  reservas={allReservas}
                  onView={handleViewReserva}
                  onEdit={handleEditReserva}
                  onDelete={handleDeleteReserva}
                  isLoading={isLoadingReservas}
                />
                
                {/* Información de paginación y controles */}
                {allReservas.length > 0 && (
                  <Paper 
                    variant="outlined" 
                    sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      mt: 3, 
                      p: 2,
                      borderLeft: '4px solid',
                      borderLeftColor: 'primary.main'
                    }}
                  >
                    <TextField
                      select
                      label="Reservas por página"
                      value={paginationState.perPage}
                      onChange={handlePerPageChange}
                      variant="outlined"
                      size="small"
                      sx={{ minWidth: '150px' }}
                      SelectProps={{
                        native: true,
                      }}
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                      <option value={20}>20</option>
                      <option value={25}>25</option>
                    </TextField>
                    
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Página {paginationState.currentPage} de {totalPages} • {totalItems} reservas {emailFilter || paisFilter || ciudadFilter ? 'filtradas' : 'en total'}
                      </Typography>
                      <Pagination
                        count={totalPages}
                        page={paginationState.currentPage}
                        onChange={handleReservasPageChange}
                        color="primary"
                        size="medium"
                        showFirstButton
                        showLastButton
                      />
                    </Box>
                  </Paper>
                )}
              </>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <IoTDashboard />
          </TabPanel>
        </Paper>
      </Box>

      {/* Dialog para ver detalles de la reserva */}
      <Dialog 
        open={viewDialogOpen} 
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Detalles de la Reserva
        </DialogTitle>
        <DialogContent>
          {reservaToView && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1"><strong>ID:</strong> {reservaToView.id}</Typography>
              <Typography variant="body1"><strong>Usuario:</strong> {reservaToView.emailCliente}</Typography>
              <Typography variant="body1"><strong>Espacio:</strong> {reservaToView.espacio?.nombre}</Typography>
              <Typography variant="body1"><strong>Lugar:</strong> {reservaToView.espacio?.lugar?.nombre}</Typography>
              <Typography variant="body1"><strong>Fecha Inicio:</strong> {new Date(reservaToView.fechaInicio).toLocaleString()}</Typography>
              <Typography variant="body1"><strong>Fecha Fin:</strong> {new Date(reservaToView.fechaFin).toLocaleString()}</Typography>
              <Typography variant="body1"><strong>Estado:</strong> {reservaToView.estado}</Typography>
              {reservaToView.notas && (
                <Typography variant="body1"><strong>Notas:</strong> {reservaToView.notas}</Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de edición de reserva */}
      <ReservaDialog
        open={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false);
          setReservaToEdit(null);
          setServerError('');
        }}
        onSubmit={handleUpdateReserva}
        espacio={reservaToEdit?.espacio || null}
        isLoading={isUpdating}
        serverError={serverError}
        defaultEmail={reservaToEdit?.emailCliente || ''}
        reservaExistente={reservaToEdit}
        modoEdicion={true}
      />

      {/* Dialog de confirmación de eliminación */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Confirmar Cancelación</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Estás seguro de que quieres cancelar esta reserva?
            {reservaToDelete && (
              <Box sx={{ mt: 2, p: 2, backgroundColor: 'grey.100', borderRadius: 1 }}>
                <Typography variant="subtitle2">Detalles de la reserva:</Typography>
                <Typography variant="body2">
                  <strong>Usuario:</strong> {reservaToDelete.emailCliente}
                </Typography>
                <Typography variant="body2">
                  <strong>Espacio:</strong> {reservaToDelete.espacio?.nombre}
                </Typography>
                <Typography variant="body2">
                  <strong>Fecha:</strong> {dayjs.utc(reservaToDelete.fechaInicio).format('DD/MM/YYYY')}
                </Typography>
                <Typography variant="body2">
                  <strong>Horario:</strong> {dayjs.utc(reservaToDelete.fechaInicio).format('HH:mm')} - {dayjs.utc(reservaToDelete.fechaFin).format('HH:mm')}
                </Typography>
              </Box>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setDeleteConfirmOpen(false)}
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button 
            onClick={confirmDeleteReserva}
            color="error" 
            variant="contained"
            disabled={isDeleting}
          >
            {isDeleting ? 'Cancelando...' : 'Sí, Cancelar Reserva'}
          </Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}
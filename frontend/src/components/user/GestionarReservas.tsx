import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
  Chip,
  Alert,
  Divider,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  TextField,
  Paper,
  Tab,
  Tabs
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  LocationOn as LocationIcon,
  Person as PersonIcon,
  Add as AddIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import type { Reserva, CreateReservaRequest, Espacio } from '../../types';
import { reservasService } from '../../services/api';
import { useReservas } from '../../hooks/useReservas';
import ReservaDialog from './ReservaDialog';
import LugarEspacioViewer from './LugarEspacioViewer';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index, ...other }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`reservas-tabpanel-${index}`}
      aria-labelledby={`reservas-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ py: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default function GestionarReservas() {
  // Estados principales
  const { reservas, isLoading, error, refetch } = useReservas();
  const [tabValue, setTabValue] = useState(0);
  
  // Estados para reservas
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [reservaToEdit, setReservaToEdit] = useState<Reserva | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reservaToDelete, setReservaToDelete] = useState<Reserva | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);
  
  // Estados para autenticación por email (ver mis reservas)
  const [userEmail, setUserEmail] = useState<string>('');
  const [showEmailInput, setShowEmailInput] = useState(true);
  
  // Estados para crear nueva reserva
  const [newReservaEmail, setNewReservaEmail] = useState<string>('');
  const [showNewReservaEmailInput, setShowNewReservaEmailInput] = useState(true);
  
  // Estados compartidos
  const [serverError, setServerError] = useState<string>('');
  const [showFallbackOption, setShowFallbackOption] = useState(false);
  const [selectedEspacio, setSelectedEspacio] = useState<Espacio | null>(null);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // Resetear estado de nueva reserva cuando se cambia a la tab "Nueva Reserva"
  useEffect(() => {
    if (tabValue === 1) {
      // Si cambiamos a la tab "Nueva Reserva", resetear el estado del email
      setShowNewReservaEmailInput(true);
      setNewReservaEmail('');
      setSelectedEspacio(null);
    }
  }, [tabValue]);

  const reservasArray = reservas || [];
  
  // Filtrar reservas por email del usuario
  const reservasFiltradas = !showEmailInput && userEmail 
    ? reservasArray.filter(reserva => reserva.emailCliente === userEmail)
    : reservasArray;

  const handleEditClick = (reserva: Reserva) => {
    setReservaToEdit(reserva);
    setServerError('');
    setEditDialogOpen(true);
  };

  const handleDeleteClick = (reserva: Reserva) => {
    setReservaToDelete(reserva);
    setDeleteConfirmOpen(true);
  };

  const handleSaveReserva = async (reservaData: CreateReservaRequest) => {
    if (!reservaToEdit) return;
    
    setUpdating(true);
    setServerError('');
    try {


      // Workaround: No enviar emailCliente en actualizaciones debido a bug en backend
      // El backend convierte incorrectamente emailCliente → usuarioEmail
      const updateData = {
        espacioId: reservaData.espacioId,
        // emailCliente: NO enviar este campo para evitar el error del backend
        fechaInicio: reservaData.fechaInicio,
        fechaFin: reservaData.fechaFin,
        notas: reservaData.notas || ''
      };

      await reservasService.update(reservaToEdit.id, updateData);
      setEditDialogOpen(false);
      setReservaToEdit(null);
      refetch();
    } catch (error: any) {
      console.error('Error actualizando reserva:', error);
      
      // Extraer mensaje de error específico del backend
      let errorMessage = 'Error desconocido al actualizar la reserva';
      
      if (error?.status === 500) {
        setShowFallbackOption(true);
        errorMessage = `Error interno del servidor al actualizar la reserva. 

⚠️ Problema conocido del backend:
• El backend tiene un bug con el mapeo de campos en actualizaciones
• Hemos aplicado un workaround temporal omitiendo ciertos campos

🔧 Si el problema persiste:
• Usa la opción "Recrear Reserva" como alternativa
• Esta opción elimina y recrea la reserva con los nuevos datos

📋 Detalles técnicos: Error 500 - Internal Server Error (backend mapping bug)`;
      } else if (error?.errors?.message) {
        errorMessage = error.errors.message;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      setServerError(errorMessage);
      throw error; // Re-throw para que ReservaDialog pueda manejarlo
    } finally {
      setUpdating(false);
    }
  };

  // Función alternativa: recrear reserva (eliminar + crear nueva)
  const handleRecreateReserva = async (reservaData: CreateReservaRequest) => {
    if (!reservaToEdit) return;
    
    setUpdating(true);
    setServerError('');
    try {
      // Paso 1: Eliminar la reserva existente
      await reservasService.delete(reservaToEdit.id);
      
      // Paso 2: Crear nueva reserva
      await reservasService.create(reservaData);
      
      setEditDialogOpen(false);
      setReservaToEdit(null);
      setShowFallbackOption(false);
      refetch();
    } catch (error: any) {
      console.error('Error recreando reserva:', error);
      setServerError(`Error al recrear la reserva: ${error?.message || 'Error desconocido'}`);
      throw error;
    } finally {
      setUpdating(false);
    }
  };



  const handleConfirmDelete = async () => {
    if (!reservaToDelete) return;
    
    setDeleting(true);
    try {
      await reservasService.delete(reservaToDelete.id);
      setDeleteConfirmOpen(false);
      setReservaToDelete(null);
      refetch();
    } catch (error) {
      console.error('Error eliminando reserva:', error);
    } finally {
      setDeleting(false);
    }
  };

  // Función para crear nueva reserva con email predefinido
  const handleCreateNewReserva = async (reservaData: CreateReservaRequest) => {
    setUpdating(true);
    try {
      // Usar el email que el usuario ingresó para nueva reserva
      const reservaWithEmail = {
        ...reservaData,
        emailCliente: newReservaEmail
      };
      
      await reservasService.create(reservaWithEmail);
      setCreateDialogOpen(false);
      setSelectedEspacio(null);
      refetch();
      
      // Opcionalmente cambiar a la pestaña de reservas para ver la nueva
      setTabValue(0);
    } catch (error: any) {
      console.error('Error creando reserva:', error);
      throw error; // Re-throw para que ReservaDialog pueda manejarlo
    } finally {
      setUpdating(false);
    }
  };

  const getEstadoColor = (fechaInicio: string, fechaFin: string) => {
    const ahora = dayjs();
    const inicio = dayjs(fechaInicio.replace('Z', ''));
    const fin = dayjs(fechaFin.replace('Z', ''));
    
    if (fin.isBefore(ahora)) {
      return { color: 'success', label: 'Completada' };
    } else if (inicio.isBefore(ahora) && fin.isAfter(ahora)) {
      return { color: 'warning', label: 'En progreso' };
    } else {
      return { color: 'info', label: 'Programada' };
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        Error cargando las reservas: {error.message || 'Error desconocido'}
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <CalendarIcon />
        Gestionar Reservas
      </Typography>
      
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Aquí puedes ver, editar y eliminar todas tus reservas existentes. Al editar una reserva, 
        podrás usar la misma interfaz interactiva de calendario que al crear una nueva reserva.
      </Typography>

      {/* Filtro por email del usuario */}
      {showEmailInput && (
        <Paper sx={{ p: 3, mb: 3, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.200' }}>
          <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
            🔐 Acceso a Mis Reservas
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Ingresa tu email para ver solo tus reservas
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end' }}>
            <TextField
              label="Tu email"
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="usuario@ejemplo.com"
              variant="outlined"
              size="small"
              sx={{ flexGrow: 1 }}
            />
            <Button 
              variant="contained" 
              onClick={() => setShowEmailInput(false)}
              disabled={!userEmail.trim() || !/\S+@\S+\.\S+/.test(userEmail)}
            >
              Ver Mis Reservas
            </Button>
          </Box>
        </Paper>
      )}

      {/* Contenido principal con Tabs */}
      {!showEmailInput && (
        <>
          <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Panel de Usuario: {userEmail}
            </Typography>
            <Button
              variant="outlined"
              onClick={() => {
                setShowEmailInput(true);
                setUserEmail('');
              }}
              size="small"
            >
              Cambiar usuario
            </Button>
          </Box>

          {/* Tabs de navegación */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
            <Tabs 
              value={tabValue} 
              onChange={(_, newValue) => {
                setTabValue(newValue);
                // Al cambiar a "Nueva Reserva", resetear el estado
                if (newValue === 1) {
                  setShowNewReservaEmailInput(true);
                  setNewReservaEmail('');
                  setSelectedEspacio(null);
                }
              }}
              aria-label="reservas tabs"
            >
              <Tab 
                label={`Mis Reservas (${reservasFiltradas.length})`}
                id="reservas-tab-0"
                aria-controls="reservas-tabpanel-0"
              />
              <Tab 
                label="Nueva Reserva"
                id="reservas-tab-1"
                aria-controls="reservas-tabpanel-1"
                icon={<AddIcon />}
                iconPosition="start"
              />
            </Tabs>
          </Box>

          {/* Panel 1: Lista de Reservas Existentes */}
          <TabPanel value={tabValue} index={0}>
            {reservasFiltradas.length === 0 ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                No tienes reservas registradas con el email: {userEmail}
                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="outlined"
                    onClick={() => setTabValue(1)}
                    startIcon={<AddIcon />}
                  >
                    Crear nueva reserva
                  </Button>
                </Box>
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {reservasFiltradas.map((reserva) => {
                  const estado = getEstadoColor(reserva.fechaInicio, reserva.fechaFin);
                  const fechaInicio = dayjs(reserva.fechaInicio.replace('Z', ''));
                  const fechaFin = dayjs(reserva.fechaFin.replace('Z', ''));
                  
                  return (
                    <Grid item xs={12} md={6} lg={4} key={reserva.id}>
                      <Card 
                        sx={{ 
                          height: '100%',
                          '&:hover': { boxShadow: 6 },
                          transition: 'box-shadow 0.3s'
                        }}
                      >
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                            <Typography variant="h6" component="div" sx={{ fontWeight: 600 }}>
                              {reserva.espacio?.nombre || `Espacio ${reserva.espacioId}`}
                            </Typography>
                            <Chip 
                              label={estado.label}
                              color={estado.color as any}
                              size="small"
                              variant="outlined"
                            />
                          </Box>

                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                            {reserva.espacio?.lugar && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LocationIcon fontSize="small" color="action" />
                                <Typography variant="body2" color="text.secondary">
                                  {reserva.espacio.lugar.nombre}, {reserva.espacio.lugar.ciudad}
                                </Typography>
                              </Box>
                            )}

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PersonIcon fontSize="small" color="action" />
                              <Typography variant="body2" color="text.secondary">
                                {reserva.emailCliente}
                              </Typography>
                            </Box>

                            <Divider sx={{ my: 1 }} />

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <CalendarIcon fontSize="small" color="primary" />
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {fechaInicio.format('dddd, DD MMMM YYYY')}
                              </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <TimeIcon fontSize="small" color="primary" />
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {fechaInicio.format('HH:mm')} - {fechaFin.format('HH:mm')}
                              </Typography>
                            </Box>

                            {reserva.notas && (
                              <Box sx={{ mt: 1 }}>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Notas:
                                </Typography>
                                <Typography variant="body2">
                                  {reserva.notas}
                                </Typography>
                              </Box>
                            )}
                          </Box>

                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
                            <IconButton 
                              onClick={() => handleEditClick(reserva)}
                              color="primary"
                              size="small"
                            >
                              <EditIcon />
                            </IconButton>
                            <IconButton 
                              onClick={() => handleDeleteClick(reserva)}
                              color="error"
                              size="small"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </TabPanel>

          {/* Panel 2: Crear Nueva Reserva */}
          <TabPanel value={tabValue} index={1}>
            {showNewReservaEmailInput ? (
              // Paso 1: Solicitar email para crear nueva reserva
              <Paper sx={{ p: 4, maxWidth: 600, mx: 'auto' }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    <PersonIcon color="primary" />
                    Nueva Reserva
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Para crear una nueva reserva, primero ingresa tu email
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <TextField
                    fullWidth
                    type="email"
                    label="Tu Email"
                    value={newReservaEmail}
                    onChange={(e) => setNewReservaEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    variant="outlined"
                    required
                    error={!!newReservaEmail && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newReservaEmail) || newReservaEmail.length < 5)}
                    helperText={!!newReservaEmail && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newReservaEmail) ? 'Email inválido' : newReservaEmail.length < 5 ? 'El email debe tener al menos 5 caracteres' : '')}
                    InputProps={{
                      startAdornment: <PersonIcon sx={{ mr: 1, color: 'action.active' }} />
                    }}
                  />
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    <Button
                      variant="outlined"
                      onClick={() => setTabValue(0)}
                      size="large"
                    >
                      Cancelar
                    </Button>
                    <Button
                      variant="contained"
                      onClick={() => {
                        if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newReservaEmail) && newReservaEmail.length >= 5) {
                          setShowNewReservaEmailInput(false);
                        }
                      }}
                      disabled={!(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(newReservaEmail) && newReservaEmail.length >= 5)}
                      size="large"
                      startIcon={<AddIcon />}
                    >
                      Continuar
                    </Button>
                  </Box>
                </Box>
              </Paper>
            ) : (
              // Paso 2: Mostrar interfaz de lugares y espacios con filtros
              <Box>
                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6">
                    Crear Reserva para: {newReservaEmail}
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => {
                      setShowNewReservaEmailInput(true);
                      setNewReservaEmail('');
                    }}
                  >
                    Cambiar email
                  </Button>
                </Box>
                
                <LugarEspacioViewer
                  title="Seleccionar Espacio para Reservar"
                  subtitle="Navega por los lugares disponibles y selecciona un espacio para hacer tu reserva"
                  onReservar={(espacio) => {
                    setSelectedEspacio(espacio);
                    setCreateDialogOpen(true);
                  }}
                  showReservarButton={true}
                  lugaresPerPage={3}
                  espaciosPerPage={5}
                />
              </Box>
            )}
          </TabPanel>
        </>
      )}

      {/* Dialog para editar reserva */}
      <ReservaDialog
        open={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false);
          setReservaToEdit(null);
          setServerError('');
          setShowFallbackOption(false);
        }}
        onSubmit={handleSaveReserva}
        onFallback={showFallbackOption ? handleRecreateReserva : undefined}
        espacio={reservaToEdit?.espacio || null}
        isLoading={updating}
        reservaExistente={reservaToEdit}
        modoEdicion={true}
        serverError={serverError}
      />

      {/* Dialog para crear nueva reserva */}
      <ReservaDialog
        open={createDialogOpen}
        onClose={() => {
          setCreateDialogOpen(false);
          setSelectedEspacio(null);
          setServerError('');
        }}
        onSubmit={handleCreateNewReserva}
        espacio={selectedEspacio}
        isLoading={updating}
        modoEdicion={false}
        serverError={serverError}
        defaultEmail={newReservaEmail}
      />

      {/* Dialog de confirmación para eliminar */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirmar eliminación</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Estás seguro de que deseas eliminar esta reserva? Esta acción no se puede deshacer.
          </Typography>
          {reservaToDelete && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {reservaToDelete.espacio?.nombre || `Espacio ${reservaToDelete.espacioId}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {dayjs(reservaToDelete.fechaInicio.replace('Z', '')).format('DD/MM/YYYY HH:mm')} - 
                {dayjs(reservaToDelete.fechaFin.replace('Z', '')).format('HH:mm')}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirmDelete} 
            color="error" 
            variant="contained"
            disabled={deleting}
          >
            {deleting ? <CircularProgress size={20} /> : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
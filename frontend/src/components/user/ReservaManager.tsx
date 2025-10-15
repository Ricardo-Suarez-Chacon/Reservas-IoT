import { useState, useCallback } from 'react';
import { useRecoilState, useRecoilValue } from 'recoil';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import DialogContentText from '@mui/material/DialogContentText';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NotesIcon from '@mui/icons-material/Notes';
import ReservaDialog from './ReservaDialog';
import ReservasTable from './ReservasTable';
import LugarEspacioViewer from './LugarEspacioViewer';
import { useEspacios } from '../../hooks/useEspacios';
import { reservasService } from '../../services/api';
import { useReservas } from '../../hooks/useReservas';
import { userEmailAtom, isUserAuthenticatedSelector } from '../../state/atoms';
import { isEmailConfirmedAtom } from '../../state/atoms';
import { extractErrorMessage, formatValidationErrors } from '../../utils/errorHandling';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/es';
import type { Espacio, CreateReservaRequest, Reserva } from '../../types';

// Configurar dayjs
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('es');

export default function ReservaManager() {
  // Estados de Recoil para email del usuario
  const [userEmail, setUserEmail] = useRecoilState(userEmailAtom);
  const [isEmailConfirmed, setIsEmailConfirmed] = useRecoilState(isEmailConfirmedAtom);
  const isAuthenticated = useRecoilValue(isUserAuthenticatedSelector);
  const showEmailInput = !isAuthenticated;

  const { createReserva } = useEspacios();
  const { 
    reservas, 
    isLoading: isLoadingReservas, 
    invalidateReservas
  } = useReservas();

  // No aplicamos filtros del lado del servidor, los manejamos del lado del cliente

  // Filtrar reservas del lado del cliente para asegurar que solo se muestren las del usuario
  const reservasDelUsuario = reservas.filter(reserva => {
    if (!isAuthenticated || !userEmail) return false;
    
    // Comparar el email del cliente con el email del usuario autenticado
    return reserva.emailCliente?.toLowerCase() === userEmail.toLowerCase();
  });
  
  // Estado para las tabs
  const [activeTab, setActiveTab] = useState(0);
  
  // Estados para reserva
  const [reservaDialogOpen, setReservaDialogOpen] = useState(false);
  const [espacioToReserva, setEspacioToReserva] = useState<Espacio | null>(null);
  const [isCreatingReserva, setIsCreatingReserva] = useState(false);
  const [reservaServerError, setReservaServerError] = useState<string>('');
  
  // Estados para notificaciones
  const [notification, setNotification] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'info'
  });

  // Estados para gestión de reservas (editar/eliminar)
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [reservaToEdit, setReservaToEdit] = useState<Reserva | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reservaToDelete, setReservaToDelete] = useState<Reserva | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [reservaToView, setReservaToView] = useState<Reserva | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Manejar selección de espacio para reservar
  const handleReservarEspacio = useCallback((espacio: Espacio) => {
    setEspacioToReserva(espacio);
    setReservaDialogOpen(true);
  }, []);

  // Manejar creación de reserva
  const handleCreateReserva = useCallback(async (reservaData: CreateReservaRequest) => {
    setIsCreatingReserva(true);
    try {
      // Usar el email del usuario autenticado
      const reservaDataWithEmail = {
        ...reservaData,
        emailCliente: userEmail
      };
      
      await createReserva(reservaDataWithEmail);
      setReservaDialogOpen(false);
      setEspacioToReserva(null);
      setReservaServerError(''); // Limpiar errores
      // Invalidar cache de reservas para refrescar la tabla
      invalidateReservas();
      setNotification({
        open: true,
        message: '¡Reserva creada exitosamente!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al crear reserva:', error);
      const errorMessage = extractErrorMessage(error);
      const formattedMessage = formatValidationErrors(errorMessage);
      
      // Mostrar error en el diálogo en lugar del snackbar
      setReservaServerError(formattedMessage);
    } finally {
      setIsCreatingReserva(false);
    }
  }, [userEmail, createReserva, invalidateReservas]);

  // Handlers para tabla de reservas (Tab 2)
  const handleViewReserva = useCallback((reserva: Reserva) => {
    setReservaToView(reserva);
    setViewDialogOpen(true);
  }, []);

  const handleDeleteReserva = useCallback((reserva: Reserva) => {
    setReservaToDelete(reserva);
    setDeleteConfirmOpen(true);
  }, []);

  const handleEditReserva = useCallback((reserva: Reserva) => {
    setReservaToEdit(reserva);
    setEditDialogOpen(true);
  }, []);

  const confirmDeleteReserva = useCallback(async () => {
    if (!reservaToDelete) return;
    
    setIsDeleting(true);
    try {
      // Usar el endpoint correcto de cancelación
      await reservasService.cancel(reservaToDelete.id);
      setDeleteConfirmOpen(false);
      setReservaToDelete(null);
      invalidateReservas();
      setNotification({
        open: true,
        message: '¡Reserva cancelada exitosamente!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al eliminar/cancelar reserva:', error);
      setNotification({
        open: true,
        message: 'Error al cancelar la reserva. Intenta nuevamente.',
        severity: 'error'
      });
    } finally {
      setIsDeleting(false);
    }
  }, [reservaToDelete, invalidateReservas]);

  const handleUpdateReserva = useCallback(async (reservaData: CreateReservaRequest) => {
    if (!reservaToEdit) return;
    
    setIsUpdating(true);
    try {
      // Basado en el curl que funciona, enviamos espacioId pero NO emailCliente
      const finalUpdateData = {
        espacioId: reservaData.espacioId,
        fechaInicio: reservaData.fechaInicio,
        fechaFin: reservaData.fechaFin,
        notas: reservaData.notas
        // NO enviamos emailCliente en la actualización
      };
      
      await reservasService.update(reservaToEdit.id, finalUpdateData);
      setEditDialogOpen(false);
      setReservaToEdit(null);
      invalidateReservas();
      setNotification({
        open: true,
        message: '¡Reserva actualizada exitosamente!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al actualizar reserva:', error);
      const errorMessage = extractErrorMessage(error);
      const formattedMessage = formatValidationErrors(errorMessage);
      setNotification({
        open: true,
        message: formattedMessage,
        severity: 'error'
      });
    } finally {
      setIsUpdating(false);
    }
  }, [reservaToEdit, userEmail, invalidateReservas]);

  return (
    <Box sx={{ backgroundColor: 'grey.50', minHeight: '100vh', p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
          Gestión de Reservas
        </Typography>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs 
          value={activeTab} 
          onChange={(_, newValue) => setActiveTab(newValue)}
          aria-label="Tabs de reservas"
        >
          <Tab label="Hacer Reserva" />
          <Tab label="Mis Reservas" />
        </Tabs>
      </Box>

      {/* Tab Panel 0: Hacer Reserva */}
      {activeTab === 0 && (
        <>
          {/* Formulario de email del usuario */}
          {showEmailInput ? (
            <Box sx={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              minHeight: 800,
              width: '1000px',
              mx: 'auto'
            }}>
              <Paper sx={{ p: 4, width: '600px' }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <PersonIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                  <Typography variant="h5" component="h3" sx={{ fontWeight: 600, mb: 1 }}>
                    Identificación de Usuario
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Ingresa tu email para acceder al sistema de reservas
                  </Typography>
                </Box>

                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={userEmail}
                  onChange={(e) => {
                    setUserEmail(e.target.value);
                    if (isEmailConfirmed) setIsEmailConfirmed(false);
                  }}
                  placeholder="usuario@ejemplo.com"
                  variant="outlined"
                  sx={{ mb: 3 }}
                  error={!!userEmail && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(userEmail) || userEmail.length < 5)}
                  helperText={!!userEmail && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(userEmail) ? 'Email inválido' : userEmail.length < 5 ? 'El email debe tener al menos 5 caracteres' : 'Este email se usará para identificar tus reservas')}
                />

                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => {
                    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(userEmail) && userEmail.length >= 5) {
                      setUserEmail(userEmail.trim());
                      setIsEmailConfirmed(true);
                    }
                  }}
                  disabled={!(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(userEmail) && userEmail.length >= 5)}
                  size="large"
                >
                  Continuar
                </Button>
              </Paper>
            </Box>
          ) : (
            // Mostrar interfaz completa de reservas con filtros y paginación
            <Box sx={{ width: '1000px', mx: 'auto', px: { xs: 2, sm: 3 } }}>
              <LugarEspacioViewer 
                onReservar={handleReservarEspacio}
                title="Selecciona un espacio para hacer una reserva"
                showReservarButton={true}
              />
            </Box>
          )}
        </>
      )}

            {/* Tab Panel 1: Mis Reservas */}
      {activeTab === 1 && (
        <Box sx={{ width: '1000px', mx: 'auto', px: { xs: 2, sm: 3 } }}>
          <Box sx={{ mb: 1 }}>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 600, mb: 1 }}>
              Gestionar Reservas
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              Administra tus reservas existentes
            </Typography>
          </Box>
          
          {!isLoadingReservas && reservasDelUsuario.length === 0 ? (
            <Box sx={{ 
              textAlign: 'center', 
              py: 6,
              backgroundColor: 'grey.50',
              borderRadius: 2,
              border: '2px dashed',
              borderColor: 'grey.300'
            }}>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                No tienes reservas aún
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ve a la pestaña "Hacer Reserva" para crear tu primera reserva
              </Typography>
            </Box>
          ) : (
            <ReservasTable
              reservas={reservasDelUsuario}
              onView={handleViewReserva}
              onEdit={handleEditReserva}
              onDelete={handleDeleteReserva}
              isLoading={isLoadingReservas}
            />
          )}
        </Box>
      )}

      {/* Dialog de reserva */}
      <ReservaDialog
        open={reservaDialogOpen}
        onClose={() => {
          setReservaDialogOpen(false);
          setEspacioToReserva(null);
          setReservaServerError('');
        }}
        onSubmit={handleCreateReserva}
        espacio={espacioToReserva}
        isLoading={isCreatingReserva}
        serverError={reservaServerError}
        defaultEmail={userEmail}
      />

      {/* Dialog de edición de reserva */}
      <ReservaDialog
        open={editDialogOpen}
        onClose={() => {
          setEditDialogOpen(false);
          setReservaToEdit(null);
        }}
        onSubmit={handleUpdateReserva}
        espacio={reservaToEdit?.espacio || null}
        isLoading={isUpdating}
        serverError=""
        defaultEmail={userEmail}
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

      {/* Dialog de detalles de reserva */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CalendarTodayIcon color="primary" />
            <Typography variant="h6" component="span">
              Detalles de la Reserva
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          {reservaToView && (
            <Box sx={{ py: 1 }}>
              {/* Estado de la reserva */}
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Typography variant="body1" sx={{ mr: 2 }}>
                  <strong>Estado:</strong>
                </Typography>
                <Chip 
                  label={reservaToView.estado || 'Confirmada'}
                  color={
                    reservaToView.estado === 'confirmada' ? 'success' :
                    reservaToView.estado === 'cancelada' ? 'error' :
                    reservaToView.estado === 'en_progreso' ? 'warning' : 'primary'
                  }
                  size="small"
                />
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Información del espacio */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <LocationOnIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">Información del Espacio</Typography>
                </Box>
                <Box sx={{ ml: 4 }}>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Nombre:</strong> {reservaToView.espacio?.nombre || 'No disponible'}
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Capacidad:</strong> {reservaToView.espacio?.capacidad || 'No especificada'} personas
                  </Typography>
                  {reservaToView.espacio?.descripcion && (
                    <Typography variant="body1">
                      <strong>Descripción:</strong> {reservaToView.espacio.descripcion}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Información de fechas y horarios */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <AccessTimeIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">Fecha y Horario</Typography>
                </Box>
                <Box sx={{ ml: 4 }}>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Fecha:</strong> {dayjs.utc(reservaToView.fechaInicio).format('dddd, DD [de] MMMM [de] YYYY')}
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Hora de inicio:</strong> {dayjs.utc(reservaToView.fechaInicio).format('HH:mm')}
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Hora de fin:</strong> {dayjs.utc(reservaToView.fechaFin).format('HH:mm')}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Duración:</strong> {dayjs.utc(reservaToView.fechaFin).diff(dayjs.utc(reservaToView.fechaInicio), 'hours')} horas
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Información del cliente */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">Información del Cliente</Typography>
                </Box>
                <Box sx={{ ml: 4 }}>
                  <Typography variant="body1">
                    <strong>Email:</strong> {reservaToView.emailCliente}
                  </Typography>
                </Box>
              </Box>

              {/* Notas */}
              {reservaToView.notas && (
                <>
                  <Divider sx={{ mb: 3 }} />
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <NotesIcon sx={{ mr: 1, color: 'primary.main' }} />
                      <Typography variant="h6">Notas</Typography>
                    </Box>
                    <Box sx={{ ml: 4 }}>
                      <Typography variant="body1">
                        {reservaToView.notas}
                      </Typography>
                    </Box>
                  </Box>
                </>
              )}

              {/* Información técnica */}
              <Divider sx={{ mb: 3 }} />
              <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                  Información del Sistema
                </Typography>
                <Box sx={{ ml: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    <strong>ID de Reserva:</strong> {reservaToView.id}
                  </Typography>
                  {reservaToView.createdAt && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      <strong>Creada:</strong> {dayjs.utc(reservaToView.createdAt).format('DD/MM/YYYY HH:mm')}
                    </Typography>
                  )}
                  {reservaToView.updatedAt && (
                    <Typography variant="body2" color="text.secondary">
                      <strong>Última actualización:</strong> {dayjs.utc(reservaToView.updatedAt).format('DD/MM/YYYY HH:mm')}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar para notificaciones */}
      <Snackbar
        open={notification.open}
        autoHideDuration={notification.severity === 'error' ? 10000 : 6000} // Más tiempo para errores
        onClose={() => setNotification(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setNotification(prev => ({ ...prev, open: false }))} 
          severity={notification.severity}
          sx={{ 
            width: '100%',
            maxWidth: 500,
            whiteSpace: 'pre-line' // Permite saltos de línea
          }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
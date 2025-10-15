import { useState, useEffect, useCallback } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { MenuItem, Select, FormControl, InputLabel, Chip } from '@mui/material';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/es';
import type { Espacio, CreateReservaRequest, Reserva } from '../../types';
import { reservasService } from '../../services/api';

// Configurar plugins de dayjs
dayjs.extend(utc);
dayjs.extend(timezone);

interface ReservaDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (reserva: CreateReservaRequest) => Promise<void>;
  onFallback?: (reserva: CreateReservaRequest) => Promise<void>; // Función alternativa para recrear reserva
  espacio: Espacio | null;
  isLoading?: boolean;
  serverError?: string; // Para mostrar errores del servidor
  reservaExistente?: Reserva | null; // Para modo edición
  modoEdicion?: boolean; // Indica si estamos editando una reserva existente
  defaultEmail?: string; // Email predefinido para nuevas reservas
}

export default function ReservaDialog({
  open,
  onClose,
  onSubmit,
  onFallback,
  espacio,
  isLoading = false,
  serverError,
  reservaExistente = null,
  modoEdicion = false,
  defaultEmail = ''
}: ReservaDialogProps) {
  const [formData, setFormData] = useState({
    email_cliente: '',
    fecha: dayjs(),
    hora_inicio: '08:00', // Formato HH:MM (8:00 AM)
    duracion: 1, // Duración en horas
    notas: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [emailTouched, setEmailTouched] = useState(false); // Para rastrear si el usuario ha interactuado con el email

  // Función de validación de email (definida temprano para uso en useEffect)
  const validateEmail = (email: string) => {
    if (!email.trim()) {
      return 'El email es requerido';
    }
    // Validación más estricta del email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return 'Ingrese un email válido (ejemplo: usuario@dominio.com)';
    }
    return '';
  };

  // Inicializar formulario con datos de reserva existente en modo edición
  useEffect(() => {
    if (modoEdicion && reservaExistente && open) {
      const fechaInicio = dayjs(reservaExistente.fechaInicio.replace('Z', ''));
      const fechaFin = dayjs(reservaExistente.fechaFin.replace('Z', ''));
      const duracionHoras = fechaFin.diff(fechaInicio, 'minute') / 60;
      
      setFormData({
        email_cliente: reservaExistente.emailCliente,
        fecha: fechaInicio,
        hora_inicio: fechaInicio.format('HH:mm'),
        duracion: duracionHoras,
        notas: reservaExistente.notas || ''
      });
      setEmailTouched(true); // Marcar como tocado porque tiene un email válido
      setErrors({}); // Limpiar errores
    } else if (!modoEdicion && open) {
      // Resetear formulario para nueva reserva
      setFormData({
        email_cliente: defaultEmail,
        fecha: dayjs(),
        hora_inicio: '08:00',
        duracion: 1,
        notas: ''
      });
      // Solo marcar como tocado si hay un email predefinido Y es válido
      const isValidDefault = defaultEmail.length > 0 && validateEmail(defaultEmail) === '';
      setEmailTouched(isValidDefault);
      setErrors({});
    }
  }, [modoEdicion, reservaExistente, open]); // Remover defaultEmail de dependencias

  // Estado para las reservas existentes del espacio
  const [reservasExistentes, setReservasExistentes] = useState<Reserva[]>([]);
  const [loadingReservas, setLoadingReservas] = useState(false);

  // Estados para selección interactiva
  const [seleccionando, setSeleccionando] = useState(false);
  const [bloqueInicioSeleccion, setBloqueInicioSeleccion] = useState<number | null>(null);

  // Función para cargar reservas del espacio
  const loadReservasEspacio = useCallback(async () => {
    if (!espacio) return;
    
    setLoadingReservas(true);
    try {
      const fecha = formData.fecha.format('YYYY-MM-DD');
      // Obtener todas las reservas y filtrar en frontend
      const todasLasReservas = await reservasService.getAll();
      
      // Filtrar reservas para este espacio y fecha
      const reservasArray = (todasLasReservas as any).reservas || todasLasReservas.data || [];
      const reservasFiltradas = reservasArray.filter((reserva: Reserva) => {
        // El backend guarda fechas como hora local pero con indicador Z
        // Tratarlas como hora local directamente
        const fechaReserva = dayjs(reserva.fechaInicio.replace('Z', '')).format('YYYY-MM-DD');
        const coincideEspacio = reserva.espacioId === espacio.id;
        const coincideFecha = fechaReserva === fecha;
        
        // En modo edición, excluir la reserva que estamos editando
        const esLaReservaEditandose = modoEdicion && reservaExistente && reserva.id === reservaExistente.id;
        
        return coincideEspacio && coincideFecha && !esLaReservaEditandose;
      });
      
      setReservasExistentes(reservasFiltradas);
    } catch (error) {
      setReservasExistentes([]);
    } finally {
      setLoadingReservas(false);
    }
  }, [espacio, formData.fecha]);

    // Cargar reservas del espacio cuando cambie el espacio o la fecha
  useEffect(() => {
    if (espacio && open) {
      loadReservasEspacio();
    }
  }, [espacio?.id, formData.fecha, open, loadReservasEspacio]);

  // Event listener para el mouseup global
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setSeleccionando(false);
      setBloqueInicioSeleccion(null);
    };

    if (seleccionando) {
      document.addEventListener('mouseup', handleGlobalMouseUp);
      return () => {
        document.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [seleccionando]);

  // Ajustar hora de inicio si la actual no está disponible
  useEffect(() => {
    if (reservasExistentes.length > 0) {
      const opcionesDisponibles = generarOpcionesHorario();
      if (opcionesDisponibles.length > 0 && !opcionesDisponibles.includes(formData.hora_inicio)) {
        setFormData(prev => ({ 
          ...prev, 
          hora_inicio: opcionesDisponibles[0],
          duracion: 1 // Resetear duración también
        }));
      }
    }
  }, [reservasExistentes, formData.fecha]);

  // Verificar si un horario específico está ocupado
  const isHorarioOcupado = (horario: string) => {
    const [hora, minuto] = horario.split(':').map(Number);
    const fechaHorario = formData.fecha
      .hour(hora)
      .minute(minuto)
      .second(0);
    
    return reservasExistentes.some(reserva => {
      // El backend guarda fechas como hora local con indicador Z
      const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
      const finReserva = dayjs(reserva.fechaFin.replace('Z', ''));
      
      // Verificar si el horario está dentro de una reserva existente
      return (fechaHorario.isSame(inicioReserva) || fechaHorario.isAfter(inicioReserva)) && fechaHorario.isBefore(finReserva);
    });
  };

  // Calcular la duración máxima permitida sin solapamiento
  const calcularDuracionMaxima = (horaInicio: string) => {
    const [hora, minuto] = horaInicio.split(':').map(Number);
    const fechaInicio = formData.fecha
      .hour(hora)
      .minute(minuto)
      .second(0);
    
    // Límite de horario (6:00 PM)
    const limiteDia = formData.fecha.hour(18).minute(0).second(0);
    
    // En modo edición, solo limitar por el horario de operación
    if (modoEdicion) {
      const minutosDisponibles = limiteDia.diff(fechaInicio, 'minute');
      return Math.max(0, minutosDisponibles / 60);
    }
    
    // En modo creación, considerar otras reservas
    const proximaReserva = reservasExistentes
      .filter(reserva => {
        const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
        return inicioReserva.isAfter(fechaInicio);
      })
      .sort((a, b) => dayjs(a.fechaInicio.replace('Z', '')).valueOf() - dayjs(b.fechaInicio.replace('Z', '')).valueOf())[0];
    
    let limiteMaximo = limiteDia;
    if (proximaReserva) {
      const inicioProximaReserva = dayjs(proximaReserva.fechaInicio.replace('Z', ''));
      if (inicioProximaReserva.isBefore(limiteDia)) {
        limiteMaximo = inicioProximaReserva;
      }
    }
    
    const minutosDisponibles = limiteMaximo.diff(fechaInicio, 'minute');
    return Math.max(0, minutosDisponibles / 60);
  };

  // Generar opciones de horario (cada 30 minutos de 8:00 AM a 6:00 PM)
  // En modo edición: mostrar todos los horarios
  // En modo creación: solo incluir horarios que no estén completamente ocupados
  const generarOpcionesHorario = () => {
    const opciones = [];
    for (let hora = 8; hora <= 18; hora++) {
      // Verificar :00
      const horario00 = `${hora.toString().padStart(2, '0')}:00`;
      if (modoEdicion || !isHorarioOcupado(horario00)) {
        opciones.push(horario00);
      }
      
      // Verificar :30 (excepto para la última hora)
      if (hora < 18) {
        const horario30 = `${hora.toString().padStart(2, '0')}:30`;
        if (modoEdicion || !isHorarioOcupado(horario30)) {
          opciones.push(horario30);
        }
      }
    }
    return opciones;
  };

  // Generar opciones de duración basadas en la hora de inicio seleccionada
  const generarOpcionesDuracion = () => {
    const opciones = [];
    const horasMaximas = calcularDuracionMaxima(formData.hora_inicio);
    
    // Generar opciones desde 30 minutos hasta el máximo disponible
    for (let i = 0.5; i <= horasMaximas; i += 0.5) {
      const horas = Math.floor(i);
      const minutos = (i % 1) * 60;
      const texto = horas > 0 
        ? (minutos > 0 ? `${horas}h ${minutos}min` : `${horas}h`)
        : `${minutos}min`;
      opciones.push({ valor: i, texto });
    }
    return opciones;
  };

  // Calcular fecha y hora de fin
  const calcularFechaFin = () => {
    const [hora, minuto] = formData.hora_inicio.split(':').map(Number);
    const fechaInicio = formData.fecha
      .hour(hora)
      .minute(minuto)
      .second(0);
    
    const duracionMinutos = formData.duracion * 60;
    return fechaInicio.add(duracionMinutos, 'minute');
  };

  // Manejar cambio de hora de inicio y ajustar duración si es necesario
  const handleHoraInicioChange = (nuevaHora: string) => {
    const horasMaximas = calcularDuracionMaxima(nuevaHora);
    
    // Si la duración actual excede el tiempo disponible, ajustarla
    let nuevaDuracion = formData.duracion;
    if (formData.duracion > horasMaximas) {
      nuevaDuracion = Math.floor(horasMaximas * 2) / 2; // Redondear a la media hora más cercana hacia abajo
    }
    
    setFormData(prev => ({
      ...prev,
      hora_inicio: nuevaHora,
      duracion: nuevaDuracion
    }));
  };

  // Funciones para manejar selección interactiva
  const handleBloqueMouseDown = (indexBloque: number) => {
    const horaBloque = 8 + Math.floor(indexBloque / 2);
    const minutoBloque = (indexBloque % 2) * 30;
    
    // En modo edición, permitir seleccionar cualquier bloque
    // En modo creación, verificar si el bloque está ocupado
    const bloqueOcupado = !modoEdicion && reservasExistentes.some(reserva => {
      const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
      const finReserva = dayjs(reserva.fechaFin.replace('Z', ''));
      const inicioBloque = formData.fecha
        .hour(horaBloque)
        .minute(minutoBloque)
        .second(0);
      const finBloque = inicioBloque.add(30, 'minute');
      
      return (
        inicioBloque.isBefore(finReserva) && 
        finBloque.isAfter(inicioReserva)
      );
    });

    if (!bloqueOcupado) {
      setSeleccionando(true);
      setBloqueInicioSeleccion(indexBloque);
      
      // Establecer la hora de inicio basada en el bloque
      const nuevaHora = `${horaBloque.toString().padStart(2, '0')}:${minutoBloque.toString().padStart(2, '0')}`;
      setFormData(prev => ({
        ...prev,
        hora_inicio: nuevaHora,
        duracion: 0.5 // Mínimo 30 minutos
      }));
    }
  };

  const handleBloqueMouseEnter = (indexBloque: number) => {
    if (seleccionando && bloqueInicioSeleccion !== null) {
      const inicio = Math.min(bloqueInicioSeleccion, indexBloque);
      const fin = Math.max(bloqueInicioSeleccion, indexBloque);
      
      // En modo edición, permitir cualquier rango
      // En modo creación, verificar que no hay bloques ocupados en el rango
      const rangoOcupado = !modoEdicion && Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i)
        .some(idx => {
          const horaBloque = 8 + Math.floor(idx / 2);
          const minutoBloque = (idx % 2) * 30;
          
          return reservasExistentes.some(reserva => {
            const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
            const finReserva = dayjs(reserva.fechaFin.replace('Z', ''));
            const inicioBloque = formData.fecha
              .hour(horaBloque)
              .minute(minutoBloque)
              .second(0);
            const finBloque = inicioBloque.add(30, 'minute');
            
            return (
              inicioBloque.isBefore(finReserva) && 
              finBloque.isAfter(inicioReserva)
            );
          });
        });

      if (!rangoOcupado) {
        const horaInicio = 8 + Math.floor(inicio / 2);
        const minutoInicio = (inicio % 2) * 30;
        const duracionBloques = fin - inicio + 1;
        const nuevaDuracion = duracionBloques * 0.5;
        
        const nuevaHora = `${horaInicio.toString().padStart(2, '0')}:${minutoInicio.toString().padStart(2, '0')}`;
        
        setFormData(prev => ({
          ...prev,
          hora_inicio: nuevaHora,
          duracion: nuevaDuracion
        }));
      }
    }
  };

  const handleMouseUp = () => {
    setSeleccionando(false);
    setBloqueInicioSeleccion(null);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validar email
    const emailError = validateEmail(formData.email_cliente);
    if (emailError) {
      newErrors.email_cliente = emailError;
    }

    // Construir fecha y hora de inicio correctamente
    const [hora, minutos] = formData.hora_inicio.split(':').map(Number);
    const fechaInicio = formData.fecha
      .hour(hora)
      .minute(minutos)
      .second(0)
      .millisecond(0);
    
    // Validar que la fecha no sea en el pasado
    if (fechaInicio.isBefore(dayjs())) {
      newErrors.fecha = 'La fecha y hora de inicio no puede ser en el pasado';
    }

    if (formData.duracion < 0.5) {
      newErrors.duracion = 'La duración mínima es 30 minutos';
    }

    // Calcular fecha de fin añadiendo la duración
    const fechaFin = fechaInicio.add(formData.duracion, 'hour');
    
    // Validar que la hora de fin no pase de las 6:00 PM
    const horaFin = fechaFin.hour();
    if (horaFin > 18 || (horaFin === 18 && fechaFin.minute() > 0)) {
      newErrors.duracion = 'La reserva no puede terminar después de las 6:00 PM';
    }

    // Validar solapamiento con reservas existentes (solo en modo creación)
    if (!modoEdicion) {
      const hayConflicto = reservasExistentes.some(reserva => {
        const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
        const finReserva = dayjs(reserva.fechaFin.replace('Z', ''));
        
        // Verificar si hay solapamiento
        return (
          (fechaInicio.isBefore(finReserva) && fechaFin.isAfter(inicioReserva))
        );
      });

      if (hayConflicto) {
        newErrors.duracion = 'El horario seleccionado se solapa con una reserva existente';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Función para verificar si el formulario puede ser enviado
  const isFormValid = () => {
    // El email debe estar presente, ser válido, y el usuario debe haber interactuado
    const emailError = validateEmail(formData.email_cliente);
    const emailValid = !emailError && formData.email_cliente.trim().length > 0 && emailTouched;
    
    if (!emailValid) return false;

    // Verificar fecha y hora válidas
    const [hora, minutos] = formData.hora_inicio.split(':').map(Number);
    const fechaInicio = formData.fecha
      .hour(hora)
      .minute(minutos)
      .second(0)
      .millisecond(0);
    
    if (fechaInicio.isBefore(dayjs())) return false;

    // Verificar duración mínima
    if (formData.duracion < 0.5) return false;

    return true;
  };

  const handleSubmit = async () => {
    if (!espacio || !validateForm()) return;

    try {
      // Construir fecha y hora de inicio correctamente
      const [hora, minutos] = formData.hora_inicio.split(':').map(Number);
      const fechaInicio = formData.fecha
        .hour(hora)
        .minute(minutos)
        .second(0)
        .millisecond(0);
      
      // Calcular fecha de fin añadiendo la duración
      const fechaFin = fechaInicio.add(formData.duracion, 'hour');

      const reservaData: CreateReservaRequest = {
        espacioId: espacio.id,
        emailCliente: formData.email_cliente,
        fechaInicio: fechaInicio.format('YYYY-MM-DDTHH:mm:ss'),
        fechaFin: fechaFin.format('YYYY-MM-DDTHH:mm:ss'),
        notas: formData.notas
      };

      await onSubmit(reservaData);
      
      // Resetear formulario
      setFormData({
        email_cliente: '',
        fecha: dayjs(),
        hora_inicio: '08:00',
        duracion: 1,
        notas: ''
      });
      setErrors({});
      setEmailTouched(false);
    } catch (error) {
      // Error será manejado por el componente padre
    }
  };

  const handleClose = () => {
    setErrors({});
    setEmailTouched(false);
    // Resetear formulario completamente
    setFormData({
      email_cliente: '',
      fecha: dayjs(),
      hora_inicio: '08:00',
      duracion: 1,
      notas: ''
    });
    onClose();
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth={false}
        PaperProps={{
          sx: { 
            borderRadius: 2,
            width: '1200px',
            maxWidth: '90vw'
          }
        }}
      >
        <DialogTitle>
          <Typography variant="h5" component="div">
            {modoEdicion ? 'Editar Reserva' : 'Reservar Espacio'}
          </Typography>
          {espacio && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {espacio.nombre} - Capacidad: {espacio.capacidad} personas
              </Typography>
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 500 }}>
                📅 Horario de atención: 8:00 AM - 6:00 PM
              </Typography>
            </Box>
          )}
        </DialogTitle>

        <DialogContent>
          {/* Error del servidor */}
          {serverError && (
            <Alert 
              severity="error" 
              sx={{ mb: 2 }}
              onClose={() => {/* El error se limpiará desde el componente padre */}}
            >
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                ⚠️ No se pudo guardar la reserva
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                {serverError}
              </Typography>
              {modoEdicion && serverError.includes('ya está reservado') && (
                <Typography variant="caption" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
                  💡 Sugerencia: Intenta seleccionar un horario diferente o revisa si hay conflictos con otras reservas.
                </Typography>
              )}
            </Alert>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1}}>
            
            {/* Información del usuario */}
            <Box sx={{ width: '100%', maxWidth: '800px', mx: 'auto' }}>
              <Typography variant="h6" gutterBottom>
                Información del Cliente
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  fullWidth
                  label="Email del cliente"
                  type="email"
                  value={formData.email_cliente}
                  onChange={(e) => {
                    const newEmail = e.target.value;
                    setFormData(prev => ({ ...prev, email_cliente: newEmail }));
                    
                    // Marcar como tocado cuando el usuario escribe algo
                    if (newEmail.length > 0 && !emailTouched) {
                      setEmailTouched(true);
                    }
                    
                    // Validar en tiempo real y mostrar/ocultar errores
                    const emailError = validateEmail(newEmail);
                    if (emailError) {
                      setErrors(prev => ({ ...prev, email_cliente: emailError }));
                    } else {
                      setErrors(prev => {
                        const { email_cliente, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  onBlur={() => {
                    // Marcar como tocado al perder el foco si hay contenido
                    if (formData.email_cliente.length > 0) {
                      setEmailTouched(true);
                    }
                    
                    // Validar al perder el foco
                    const emailError = validateEmail(formData.email_cliente);
                    if (emailError) {
                      setErrors(prev => ({ ...prev, email_cliente: emailError }));
                    }
                  }}
                  error={!!errors.email_cliente && emailTouched}
                  helperText={emailTouched ? errors.email_cliente || '' : ''}
                  required
                  placeholder="usuario@ejemplo.com"
                  sx={{ minWidth: '400px' }}
                />
              </Box>
            </Box>

            {/* Fechas de reserva */}
            <Box>
              <Typography variant="h6" gutterBottom>
                Horario de Reserva
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* Selector de fecha */}
                <DatePicker
                  label="Fecha de reserva"
                  value={formData.fecha}
                  onChange={(newValue) => {
                    if (newValue) {
                      setFormData(prev => ({ ...prev, fecha: newValue }));
                    }
                  }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: !!errors.fecha,
                      helperText: errors.fecha
                    }
                  }}
                  minDate={dayjs()}
                />

                {/* Visualización de disponibilidad */}
                <Box sx={{ mt: 2, mb: 1 }}>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
                    📊 {modoEdicion ? 'Selecciona nuevo horario (puedes cambiar libremente)' : 'Disponibilidad del día'}
                  </Typography>
                  {modoEdicion && (
                    <Typography variant="caption" color="primary.main" sx={{ display: 'block', mb: 1 }}>
                      🔄 Modo edición: Puedes seleccionar cualquier horario. Los bloques rojos son solo informativos.
                    </Typography>
                  )}
                  {loadingReservas ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 2, backgroundColor: 'grey.50', borderRadius: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Cargando disponibilidad...
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(20, 1fr)', 
                      gap: 0.5, 
                      p: 1, 
                      backgroundColor: 'grey.50', 
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'grey.300'
                    }}>
                      {/* Generar bloques de 30 minutos de 8:00 a 18:00 (20 bloques) */}
                      {Array.from({ length: 20 }, (_, index) => {
                        const horaBloque = 8 + Math.floor(index / 2);
                        const minutoBloque = (index % 2) * 30;
                        const horaActual = `${horaBloque.toString().padStart(2, '0')}:${minutoBloque.toString().padStart(2, '0')}`;
                        
                        // Verificar si este bloque está ocupado
                        const bloqueOcupado = reservasExistentes.some(reserva => {
                          const inicioReserva = dayjs(reserva.fechaInicio.replace('Z', ''));
                          const finReserva = dayjs(reserva.fechaFin.replace('Z', ''));
                          const inicioBloque = formData.fecha
                            .hour(horaBloque)
                            .minute(minutoBloque)
                            .second(0);
                          const finBloque = inicioBloque.add(30, 'minute');
                          
                          return (
                            inicioBloque.isBefore(finReserva) && 
                            finBloque.isAfter(inicioReserva)
                          );
                        });

                        // Verificar si este bloque es parte de la selección actual
                        const [horaInicioForm, minutoInicioForm] = formData.hora_inicio.split(':').map(Number);
                        const inicioSeleccion = formData.fecha
                          .hour(horaInicioForm)
                          .minute(minutoInicioForm);
                        const finSeleccion = inicioSeleccion.add(formData.duracion * 60, 'minute');
                        const inicioBloque = formData.fecha
                          .hour(horaBloque)
                          .minute(minutoBloque);
                        const finBloque = inicioBloque.add(30, 'minute');
                        
                        const bloqueSeleccionado = 
                          inicioBloque.isBefore(finSeleccion) && 
                          finBloque.isAfter(inicioSeleccion);

                        // En modo edición, priorizar la selección sobre el estado ocupado
                        const colorFinal = bloqueSeleccionado 
                          ? '#FF8C42' // Naranja mate - seleccionado siempre tiene prioridad
                          : bloqueOcupado 
                            ? 'error.main' 
                            : 'success.light';

                        const cursorFinal = (modoEdicion || !bloqueOcupado) ? 'pointer' : 'not-allowed';

                        const hoverColor = bloqueSeleccionado 
                          ? '#E67A35' // Naranja mate más oscuro para hover
                          : (modoEdicion || !bloqueOcupado)
                            ? 'primary.light'
                            : 'error.main';

                        return (
                          <Box
                            key={index}
                            sx={{
                              height: 20,
                              backgroundColor: colorFinal,
                              borderRadius: 0.5,
                              position: 'relative',
                              cursor: cursorFinal,
                              '&:hover': {
                                backgroundColor: hoverColor
                              }
                            }}
                            title={`${horaActual} - ${bloqueSeleccionado ? 'Seleccionado' : bloqueOcupado ? (modoEdicion ? 'Otra reserva (puedes seleccionar)' : 'Ocupado') : 'Disponible'}`}
                            onMouseDown={() => handleBloqueMouseDown(index)}
                            onMouseEnter={() => handleBloqueMouseEnter(index)}
                            onMouseUp={handleMouseUp}
                          />
                        );
                      })}
                    </Box>
                  )}
                  
                  
                  
                  {/* Etiquetas de hora */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, px: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">8:00</Typography>
                    <Typography variant="caption" color="text.secondary">10:00</Typography>
                    <Typography variant="caption" color="text.secondary">12:00</Typography>
                    <Typography variant="caption" color="text.secondary">14:00</Typography>
                    <Typography variant="caption" color="text.secondary">16:00</Typography>
                    <Typography variant="caption" color="text.secondary">18:00</Typography>
                  </Box>
                  {/* Leyenda */}
                  <Box sx={{ display: 'flex', gap: 2, mt: 1, flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{ width: 12, height: 12, backgroundColor: 'success.light', borderRadius: 0.5 }} />
                      <Typography variant="caption">
                        {modoEdicion ? 'Libre' : 'Disponible'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{ width: 12, height: 12, backgroundColor: '#FF8C42', borderRadius: 0.5 }} />
                      <Typography variant="caption">Seleccionado</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{ width: 12, height: 12, backgroundColor: 'error.main', borderRadius: 0.5 }} />
                      <Typography variant="caption">
                        {modoEdicion ? 'Otras reservas (informativo)' : 'Ocupado'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                
                {/* Selectores de hora y duración */}
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <FormControl fullWidth>
                    <InputLabel>Hora de inicio</InputLabel>
                    <Select
                      value={formData.hora_inicio}
                      label="Hora de inicio"
                      onChange={(e) => handleHoraInicioChange(e.target.value)}
                    >
                      {generarOpcionesHorario().map((hora) => (
                        <MenuItem key={hora} value={hora}>
                          {hora}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel>Duración</InputLabel>
                    <Select
                      value={formData.duracion}
                      label="Duración"
                      onChange={(e) => setFormData(prev => ({ ...prev, duracion: Number(e.target.value) }))}
                      error={!!errors.duracion}
                    >
                      {generarOpcionesDuracion().map((opcion) => (
                        <MenuItem key={opcion.valor} value={opcion.valor}>
                          {opcion.texto}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>

                {/* Resumen del tiempo seleccionado */}
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'primary.50', 
                  borderRadius: 1, 
                  border: '1px solid',
                  borderColor: 'primary.200' 
                }}>
                  <Typography variant="subtitle2" color="primary.main" gutterBottom>
                    📅 Resumen de la reserva
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    <Chip 
                      label={`📅 ${formData.fecha.format('dddd, DD MMMM YYYY')}`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip 
                      label={`⏰ ${formData.hora_inicio} - ${calcularFechaFin().format('HH:mm')}`}
                      variant="outlined"
                      size="small"
                    />
                    <Chip 
                      label={`⏱️ ${generarOpcionesDuracion().find(d => d.valor === formData.duracion)?.texto}`}
                      variant="outlined"
                      size="small"
                    />
                  </Box>
                </Box>
              </Box>
            </Box>

            {/* Notas opcionales */}
            <TextField
              fullWidth
              label="Notas (opcional)"
              multiline
              rows={3}
              value={formData.notas}
              onChange={(e) => setFormData(prev => ({ ...prev, notas: e.target.value }))}
              placeholder="Información adicional sobre la reserva..."
            />

            {/* Información del costo */}
            {espacio?.precio_por_hora && (
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Costo estimado:</strong> ${espacio.precio_por_hora}/hora
                </Typography>
              </Alert>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button 
            onClick={handleClose} 
            disabled={isLoading}
            size="large"
          >
            Cancelar
          </Button>
          
          {/* Botón de fallback cuando hay error 500 y función alternativa disponible */}
          {serverError && onFallback && modoEdicion && (
            <Button 
              variant="outlined" 
              color="warning"
              onClick={async () => {
                if (!espacio || !validateForm()) return;
                
                try {
                  const [hora, minutos] = formData.hora_inicio.split(':').map(Number);
                  const fechaInicio = formData.fecha
                    .hour(hora)
                    .minute(minutos)
                    .second(0)
                    .millisecond(0);
                  
                  const fechaFin = fechaInicio.add(formData.duracion, 'hour');

                  const reservaData: CreateReservaRequest = {
                    espacioId: espacio.id,
                    emailCliente: formData.email_cliente,
                    fechaInicio: fechaInicio.format('YYYY-MM-DDTHH:mm:ss'),
                    fechaFin: fechaFin.format('YYYY-MM-DDTHH:mm:ss'),
                    notas: formData.notas
                  };

                  await onFallback(reservaData);
                  
                  // Resetear formulario si es exitoso
                  setFormData({
                    email_cliente: '',
                    fecha: dayjs(),
                    hora_inicio: '08:00',
                    duracion: 1,
                    notas: ''
                  });
                  setErrors({});
                  setEmailTouched(false);
                } catch (error) {
                  // Error será manejado por el componente padre
                }
              }}
              disabled={isLoading || !isFormValid()}
              size="large"
            >
              {isLoading ? 'Recreando...' : 'Recrear Reserva'}
            </Button>
          )}

          <Button 
            variant="contained" 
            onClick={handleSubmit}
            disabled={isLoading || !isFormValid()}
            size="large"
          >
            {isLoading ? (modoEdicion ? 'Actualizando...' : 'Creando...') : (modoEdicion ? 'Actualizar Reserva' : 'Confirmar Reserva')}
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
}
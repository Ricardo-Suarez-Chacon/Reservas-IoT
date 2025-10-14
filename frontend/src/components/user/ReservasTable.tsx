import { memo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Box,
  Typography,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import type { Reserva } from '../../types';

interface ReservasTableProps {
  reservas: Reserva[];
  onView?: (reserva: Reserva) => void;
  onEdit?: (reserva: Reserva) => void;
  onDelete?: (reserva: Reserva) => void;
  isLoading?: boolean;
}

const ReservasTable = memo(({ reservas, onView, onEdit, onDelete, isLoading }: ReservasTableProps) => {
  // Función para obtener el color del chip según el estado
  const getStatusColor = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'confirmada':
      case 'confirmado':
        return 'success';
      case 'pendiente':
        return 'warning';
      case 'cancelada':
      case 'cancelado':
        return 'error';
      case 'completada':
      case 'completado':
        return 'info';
      default:
        return 'default';
    }
  };

  // Función para formatear fechas
  const formatDate = (dateString: string) => {
    return dayjs(dateString).format('DD/MM/YYYY HH:mm');
  };

  // Función para calcular duración
  const calculateDuration = (inicio: string, fin: string) => {
    const start = dayjs(inicio);
    const end = dayjs(fin);
    const hours = end.diff(start, 'hour');
    const minutes = end.diff(start, 'minute') % 60;
    
    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            Cargando reservas...
          </Typography>
        </Box>
      </TableContainer>
    );
  }

  if (reservas.length === 0) {
    return (
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No tienes reservas registradas
          </Typography>
        </Box>
      </TableContainer>
    );
  }

  return (
    <TableContainer component={Paper} sx={{ mt: 2, mr: 3, overflowX: 'auto' }}>
      <Table>
        <TableHead>
          <TableRow sx={{ backgroundColor: 'grey.100' }}>
            <TableCell>
              <Typography variant="subtitle2" fontWeight={600}>
                Espacio
              </Typography>
            </TableCell>
            <TableCell>
              <Typography variant="subtitle2" fontWeight={600}>
                Fecha y Hora
              </Typography>
            </TableCell>
            <TableCell>
              <Typography variant="subtitle2" fontWeight={600}>
                Duración
              </Typography>
            </TableCell>
            <TableCell>
              <Typography variant="subtitle2" fontWeight={600}>
                Cliente
              </Typography>
            </TableCell>
            <TableCell>
              <Typography variant="subtitle2" fontWeight={600}>
                Estado
              </Typography>
            </TableCell>
            <TableCell align="center">
              <Typography variant="subtitle2" fontWeight={600}>
                Acciones
              </Typography>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {reservas.map((reserva) => (
            <TableRow 
              key={reserva.id}
              sx={{ 
                '&:hover': { backgroundColor: 'action.hover' },
                '&:last-child td, &:last-child th': { border: 0 }
              }}
            >
              {/* Espacio */}
              <TableCell>
                <Typography variant="body2" fontWeight={500}>
                  {reserva.espacio?.nombre || `Espacio #${reserva.espacioId}`}
                </Typography>
              </TableCell>

              {/* Fecha y Hora */}
              <TableCell>
                <Box>
                  <Typography variant="body2">
                    {formatDate(reserva.fechaInicio)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    hasta {dayjs(reserva.fechaFin).format('HH:mm')}
                  </Typography>
                </Box>
              </TableCell>

              {/* Duración */}
              <TableCell>
                <Typography variant="body2">
                  {calculateDuration(reserva.fechaInicio, reserva.fechaFin)}
                </Typography>
              </TableCell>

              {/* Cliente */}
              <TableCell>
                <Typography 
                  variant="body2" 
                  fontWeight={500}
                  sx={{ 
                    overflow: 'hidden', 
                    textOverflow: 'ellipsis', 
                    whiteSpace: 'nowrap',
                    maxWidth: '200px' 
                  }}
                >
                  {reserva.emailCliente}
                </Typography>
              </TableCell>

              {/* Estado */}
              <TableCell>
                <Chip
                  label={reserva.estado || 'Pendiente'}
                  color={getStatusColor(reserva.estado || 'pendiente')}
                  size="small"
                  variant="outlined"
                />
              </TableCell>

              {/* Acciones */}
              <TableCell align="center">
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                  {onView && (
                    <Tooltip title="Ver detalles">
                      <IconButton
                        size="small"
                        onClick={() => onView(reserva)}
                        sx={{ color: 'primary.main' }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {onEdit && reserva.estado?.toLowerCase() !== 'cancelada' && (
                    <Tooltip title="Editar reserva">
                      <IconButton
                        size="small"
                        onClick={() => onEdit(reserva)}
                        sx={{ color: 'warning.main' }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {onDelete && reserva.estado?.toLowerCase() !== 'cancelada' && (
                    <Tooltip title="Cancelar reserva">
                      <IconButton
                        size="small"
                        onClick={() => onDelete(reserva)}
                        sx={{ color: 'error.main' }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
});

ReservasTable.displayName = 'ReservasTable';

export default ReservasTable;
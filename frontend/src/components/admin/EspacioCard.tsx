import {
  Box,
  Card,
  CardContent,
  CardActions,
  Typography,
  IconButton,
  Chip,
  Tooltip
} from '@mui/material';
import { memo } from 'react';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  People as PeopleIcon,
  AttachMoney as MoneyIcon,
  Event as EventIcon,
  Work as WorkIcon
} from '@mui/icons-material';
import type { Espacio } from '../../types';

interface EspacioCardProps {
  espacio: Espacio;
  onEdit: (espacio: Espacio) => void;
  onDelete: (espacio: Espacio) => void;
  isLoading?: boolean;
}

function EspacioCard({ 
  espacio, 
  onEdit, 
  onDelete,
  isLoading = false 
}: EspacioCardProps) {
  const getTypeIcon = (type?: string) => {
    switch (type) {
      case 'reunion':
        return <EventIcon fontSize="small" />;
      case 'trabajo_compartido':
        return <WorkIcon fontSize="small" />;
      default:
        return <WorkIcon fontSize="small" />;
    }
  };

  const getTypeLabel = (type?: string) => {
    switch (type) {
      case 'reunion':
        return 'Reunión';
      case 'trabajo_compartido':
        return 'Coworking';
      default:
        return 'Espacio';
    }
  };

  const getTypeColor = (type?: string) => {
    switch (type) {
      case 'reunion':
        return 'primary';
      case 'trabajo_compartido':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <Card 
      variant="outlined" 
      sx={{ 
        ml: 3, 
        mb: 1, 
        borderLeft: '4px solid',
        borderLeftColor: espacio.disponible !== false ? 'success.main' : 'warning.main',
        backgroundColor: '#f8f9fa', // Gris suave para distinguir de lugares
        '&:hover': {
          backgroundColor: '#f1f3f4'
        }
      }}
    >
      <CardContent sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" component="h4" sx={{ fontWeight: 600, mb: 0.5 }}>
              {espacio.nombre}
            </Typography>
            
            {espacio.descripcion && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {espacio.descripcion}
              </Typography>
            )}

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              {/* Tipo de espacio */}
              {espacio.tipo && (
                <Chip
                  icon={getTypeIcon(espacio.tipo)}
                  label={getTypeLabel(espacio.tipo)}
                  size="small"
                  color={getTypeColor(espacio.tipo) as any}
                  variant="outlined"
                />
              )}

              {/* Capacidad */}
              <Chip
                icon={<PeopleIcon fontSize="small" />}
                label={`${espacio.capacidad} personas`}
                size="small"
                variant="outlined"
              />

              {/* Referencia */}
              {espacio.referencia && (
                <Chip
                  label={`Ref: ${espacio.referencia}`}
                  size="small"
                  color="info"
                  variant="outlined"
                />
              )}

              {/* Precio (si existe) */}
              {espacio.precio_por_hora && (
                <Chip
                  icon={<MoneyIcon fontSize="small" />}
                  label={`$${espacio.precio_por_hora}/hora`}
                  size="small"
                  color="success"
                  variant="outlined"
                />
              )}

              {/* Estado (si está definido) */}
              {espacio.disponible !== undefined && (
                <Chip
                  label={espacio.disponible ? 'Disponible' : 'No disponible'}
                  size="small"
                  color={espacio.disponible ? 'success' : 'warning'}
                  variant={espacio.disponible ? 'filled' : 'outlined'}
                />
              )}
            </Box>
          </Box>

          <CardActions sx={{ p: 0, ml: 1 }}>
            <Tooltip title="Editar espacio">
              <IconButton
                size="small"
                onClick={() => onEdit(espacio)}
                disabled={isLoading}
                color="primary"
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Eliminar espacio">
              <IconButton
                size="small"
                onClick={() => onDelete(espacio)}
                disabled={isLoading}
                color="error"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </CardActions>
        </Box>
      </CardContent>
    </Card>
  );
}

// Exportar componente memoizado para evitar re-renders innecesarios
export default memo(EspacioCard);
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Divider
} from '@mui/material';
import { CheckCircle as CheckIcon } from '@mui/icons-material';
import type { Lugar } from '../../types';

interface LugarCreatedDialogProps {
  open: boolean;
  lugar: Lugar | null;
  onCreateAnother: () => void;
  onClose: () => void;
}

export default function LugarCreatedDialog({ 
  open, 
  lugar, 
  onCreateAnother, 
  onClose 
}: LugarCreatedDialogProps) {
  if (!lugar) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm" 
      fullWidth
    >
      <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
        <CheckIcon sx={{ fontSize: 48, color: 'success.main', mb: 1 }} />
        <Typography variant="h6" component="div">
          ¡Lugar Creado Exitosamente!
        </Typography>
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ py: 2 }}>
          <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 600 }}>
            Datos del lugar creado:
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Nombre:
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {lugar.nombre}
              </Typography>
            </Box>
            
            <Box>
              <Typography variant="body2" color="text.secondary">
                Ubicación:
              </Typography>
              <Typography variant="body1">
                {lugar.ciudad}, {lugar.pais}
              </Typography>
            </Box>
            
            {lugar.sucursalId && (
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Sucursal ID:
                </Typography>
                <Typography variant="body1">
                  {lugar.sucursalId}
                </Typography>
              </Box>
            )}
            
            {lugar.tipoEdificacion && (
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Tipo:
                </Typography>
                <Chip 
                  label={lugar.tipoEdificacion} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                />
              </Box>
            )}
            
            {lugar.ubicacion && (lugar.ubicacion.lat || lugar.ubicacion.latitud) && (
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Coordenadas GPS:
                </Typography>
                <Typography variant="body1">
                  {(lugar.ubicacion.lat || lugar.ubicacion.latitud)?.toFixed(4)}°, {(lugar.ubicacion.lon || lugar.ubicacion.longitud)?.toFixed(4)}°
                </Typography>
              </Box>
            )}
          </Box>
          
          <Divider sx={{ my: 3 }} />
          
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            ¿Desea crear un nuevo lugar?
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
        <Button 
          onClick={onClose}
          variant="outlined"
          sx={{ minWidth: 100 }}
        >
          No
        </Button>
        <Button 
          onClick={onCreateAnother}
          variant="contained"
          sx={{ minWidth: 100 }}
        >
          Sí
        </Button>
      </DialogActions>
    </Dialog>
  );
}
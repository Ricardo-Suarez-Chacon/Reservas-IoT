import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Alert
} from '@mui/material';
import type { CreateEspacioRequest, Espacio } from '../../types';

interface EspacioFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateEspacioRequest) => Promise<void>;
  lugarId: string;
  lugarNombre: string;
  espacio?: Espacio; // Para edición
  isLoading?: boolean;
}

export default function EspacioFormDialog({
  open,
  onClose,
  onSubmit,
  lugarId,
  lugarNombre,
  espacio,
  isLoading = false
}: EspacioFormDialogProps) {
  const [formData, setFormData] = useState<CreateEspacioRequest>({
    nombre: '',
    descripcion: '',
    capacidad: 1,
    lugarId
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Inicializar el formulario cuando se abre en modo edición
  useEffect(() => {
    if (open && espacio) {
      // Modo edición
      setFormData({
        nombre: espacio.nombre,
        descripcion: espacio.descripcion || '',
        capacidad: espacio.capacidad,
        lugarId: espacio.lugarId
      });
    } else if (open && !espacio) {
      // Modo creación
      setFormData({
        nombre: '',
        descripcion: '',
        capacidad: 1,
        lugarId
      });
    }
    // Limpiar errores al abrir
    setErrors({});
  }, [open, espacio, lugarId]);

  const handleChange = (field: keyof CreateEspacioRequest) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | any
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: field === 'capacidad' 
        ? parseInt(event.target.value) || 0
        : event.target.value
    }));
  };  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio';
    }
    
    if (formData.capacidad < 1) {
      newErrors.capacidad = 'La capacidad debe ser mayor a 0';
    }

    if (formData.capacidad > 500) {
      newErrors.capacidad = 'La capacidad máxima es 500 personas';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      await onSubmit(formData);
      handleClose();
    } catch (error) {
      console.error('Error creating espacio:', error);
    }
  };

  const handleClose = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      capacidad: 1,
      lugarId
    });
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {espacio ? 'Editar Espacio' : 'Crear Nuevo Espacio'}
        <Box component="span" sx={{ display: 'block', fontSize: '0.875rem', color: 'text.secondary', mt: 0.5 }}>
          En: {lugarNombre}
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Nombre del Espacio"
            value={formData.nombre}
            onChange={handleChange('nombre')}
            error={!!errors.nombre}
            helperText={errors.nombre}
            fullWidth
            required
            placeholder="ej. Sala de Reuniones A"
          />

          <TextField
            label="Descripción"
            value={formData.descripcion || ''}
            onChange={handleChange('descripcion')}
            multiline
            rows={3}
            fullWidth
            placeholder="Describe las características del espacio..."
          />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField
              label="Capacidad"
              type="number"
              value={formData.capacidad}
              onChange={handleChange('capacidad')}
              error={!!errors.capacidad}
              helperText={errors.capacidad}
              required
              inputProps={{ min: 1, max: 500 }}
              fullWidth
            />
          </Box>

          {Object.keys(errors).length > 0 && (
            <Alert severity="error">
              Por favor, corrige los errores antes de continuar.
            </Alert>
          )}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancelar
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={isLoading}
        >
          {isLoading 
            ? (espacio ? 'Actualizando...' : 'Creando...') 
            : (espacio ? 'Actualizar Espacio' : 'Crear Espacio')
          }
        </Button>
      </DialogActions>
    </Dialog>
  );
}
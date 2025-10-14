import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  Autocomplete
} from '@mui/material';

// Definición de campo de formulario
export interface FormField<T> {
  key: keyof T;
  label: string;
  type: 'text' | 'number' | 'email' | 'select' | 'textarea' | 'autocomplete' | 'checkbox';
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  options?: string[] | { value: string; label: string }[];
  validation?: (value: any) => string | null;
  disabled?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  rows?: number;
  freeSolo?: boolean;
  onChangeCallback?: (value: any, formData: T) => Partial<T>;
}

interface GenericFormDialogProps<T> {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: T) => Promise<any>;
  title: string;
  fields: FormField<T>[];
  initialData?: Partial<T>;
  isLoading?: boolean;
  submitButtonText?: string;
  cancelButtonText?: string;
  extraContent?: React.ReactNode;
}

export default function GenericFormDialog<T extends Record<string, any>>({
  open,
  onClose,
  onSubmit,
  title,
  fields,
  initialData = {} as T,
  isLoading = false,
  submitButtonText = "Guardar",
  cancelButtonText = "Cancelar",
  extraContent
}: GenericFormDialogProps<T>) {
  const [formData, setFormData] = useState<T>({} as T);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Inicializar datos del formulario
  useEffect(() => {
    if (open) {
      const defaultValues = fields.reduce((acc, field) => {
        let defaultValue = initialData[field.key];
        
        // Para autocomplete, usar null en lugar de string vacío si no hay valor
        if (field.type === 'autocomplete' && !defaultValue) {
          (acc as any)[field.key] = null;
        } else if (!defaultValue && defaultValue !== 0) {
          (acc as any)[field.key] = field.type === 'number' ? 0 : '';
        } else {
          (acc as any)[field.key] = defaultValue;
        }
        
        return acc;
      }, {} as T);
      
      const finalFormData = { ...defaultValues, ...initialData } as T;
      setFormData(finalFormData);
      setErrors({});
    }
  }, [open, initialData]); // Removemos 'fields' de las dependencias

  const handleFieldChange = useCallback((field: FormField<T>) => (value: any) => {
    let processedValue = value;
    
    if (field.type === 'number') {
      processedValue = value === '' ? 0 : Number(value);
    } else if (field.type === 'checkbox') {
      processedValue = Boolean(value);
    }

    setFormData(prevFormData => {
      const newFormData = {
        ...prevFormData,
        [field.key]: processedValue
      };

      if (field.onChangeCallback) {
        const updates = field.onChangeCallback(processedValue, newFormData);
        Object.assign(newFormData, updates);
      }

      return newFormData;
    });

    setErrors(prev => {
      if (prev[String(field.key)]) {
        return {
          ...prev,
          [String(field.key)]: ''
        };
      }
      return prev;
    });
  }, []);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    fields.forEach(field => {
      const value = formData[field.key];
      
      if (field.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
        newErrors[String(field.key)] = `${field.label} es requerido`;
      }
      
      if (field.validation && value) {
        const validationError = field.validation(value);
        if (validationError) {
          newErrors[String(field.key)] = validationError;
        }
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    
    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error('Error al enviar formulario:', error);
    }
  };

  const renderField = (field: FormField<T>) => {
    const value = formData[field.key] || '';
    const error = errors[String(field.key)];

    switch (field.type) {
      case 'checkbox':
        return (
          <FormControlLabel
            key={String(field.key)}
            control={
              <Checkbox
                checked={Boolean(value)}
                onChange={(e) => handleFieldChange(field)(e.target.checked)}
                disabled={field.disabled}
              />
            }
            label={field.label}
          />
        );

      case 'select':
        return (
          <FormControl key={String(field.key)} fullWidth error={!!error}>
            <InputLabel>{field.label}</InputLabel>
            <Select
              value={value}
              onChange={(e) => handleFieldChange(field)(e.target.value)}
              disabled={field.disabled}
              label={field.label}
            >
              {field.options?.map((option) => {
                const optionValue = typeof option === 'string' ? option : option.value;
                const optionLabel = typeof option === 'string' ? option : option.label;
                return (
                  <MenuItem key={optionValue} value={optionValue}>
                    {optionLabel}
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
        );

      case 'autocomplete':
        const autocompleteOptions = field.options?.map(option => 
          typeof option === 'string' ? option : option.label
        ) || [];
        
        // Manejar valor vacío para autocomplete
        const autocompleteValue = value === '' || value === null || value === undefined ? null : value;
        
        return (
          <Autocomplete
            key={`${title}-${String(field.key)}`}
            options={autocompleteOptions}
            value={autocompleteValue}
            onChange={(_, newValue) => handleFieldChange(field)(newValue || '')}
            freeSolo={field.freeSolo}
            disabled={field.disabled}
            isOptionEqualToValue={(option, value) => {
              if (value === null || value === undefined) return option === null || option === undefined;
              return String(option) === String(value);
            }}
            clearOnEscape
            renderInput={(params) => (
              <TextField
                {...params}
                label={field.label}
                error={!!error}
                helperText={error || field.helperText}
                required={field.required}
              />
            )}
          />
        );

      default:
        return (
          <TextField
            key={`${title}-${String(field.key)}`}
            fullWidth
            label={field.label}
            type={field.type}
            value={value || ''}
            onChange={(e) => handleFieldChange(field)(e.target.value)}
            error={!!error}
            helperText={error || field.helperText}
            required={field.required}
            disabled={field.disabled}
            placeholder={field.placeholder}
            multiline={field.type === 'textarea'}
            rows={field.rows || 1}
            inputProps={{
              maxLength: field.maxLength,
              min: field.min,
              max: field.max
            }}
          />
        );
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {fields.map(renderField)}
          {extraContent}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isLoading}>
          {cancelButtonText}
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={isLoading}>
          {submitButtonText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
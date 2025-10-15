import { atom, selector } from 'recoil';
// Estado de confirmación de email
export const isEmailConfirmedAtom = atom<boolean>({
  key: 'isEmailConfirmed',
  default: false
});
import type { Lugar, Espacio, Reserva, AppState } from '../types';

// === ATOMS (Estado base) ===

// Estado de la aplicación
export const appStateAtom = atom<AppState>({
  key: 'appState',
  default: {
    loading: false,
    error: null
  }
});

// Estado del usuario autenticado
export const userEmailAtom = atom<string>({
  key: 'userEmail',
  default: ''
});

export const isUserAuthenticatedSelector = selector({
  key: 'isUserAuthenticated',
  get: ({ get }) => {
    const email = get(userEmailAtom).trim();
    const isConfirmed = get(isEmailConfirmedAtom);
    // Validar formato y longitud mínima
    const isValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length >= 5;
    return isValid && isConfirmed;
  }
});

// Lugares
export const lugaresAtom = atom<Lugar[]>({
  key: 'lugares',
  default: []
});

// Espacios
export const espaciosAtom = atom<Espacio[]>({
  key: 'espacios',
  default: []
});

// Reservas
export const reservasAtom = atom<Reserva[]>({
  key: 'reservas',
  default: []
});

// Paginación de reservas
export const reservasPaginationAtom = atom({
  key: 'reservasPagination',
  default: {
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1
  }
});

// === SELECTORS (Estado derivado) ===

// Espacios por lugar
export const espaciosPorLugarSelector = selector({
  key: 'espaciosPorLugar',
  get: ({ get }) => {
    const espacios = get(espaciosAtom);
    const lugares = get(lugaresAtom);
    
    return lugares.map(lugar => ({
      lugar,
      espacios: espacios.filter(espacio => espacio.lugarId === lugar.id)
    }));
  }
});

// Espacios disponibles
export const espaciosDisponiblesSelector = selector({
  key: 'espaciosDisponibles',
  get: ({ get }) => {
    const espacios = get(espaciosAtom);
    return espacios.filter(espacio => espacio.disponible);
  }
});

// Loading state general
export const isLoadingSelector = selector({
  key: 'isLoading',
  get: ({ get }) => {
    const appState = get(appStateAtom);
    return appState.loading;
  }
});

// Error state general
export const errorSelector = selector({
  key: 'error',
  get: ({ get }) => {
    const appState = get(appStateAtom);
    return appState.error;
  }
});
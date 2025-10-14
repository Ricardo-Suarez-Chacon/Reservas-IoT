// Datos de países y ciudades de América

export interface Country {
  code: string;
  name: string;
  cities: string[];
}

export const AMERICAN_COUNTRIES: Country[] = [
  {
    code: 'AR',
    name: 'Argentina',
    cities: [
      'Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'La Plata', 'San Miguel de Tucumán',
      'Mar del Plata', 'Salta', 'Santa Fe', 'San Juan', 'Resistencia', 'Neuquén'
    ]
  },
  {
    code: 'BO',
    name: 'Bolivia',
    cities: [
      'La Paz', 'Santa Cruz de la Sierra', 'Cochabamba', 'Sucre', 'Oruro', 'Potosí',
      'Tarija', 'Trinidad'
    ]
  },
  {
    code: 'BR',
    name: 'Brasil',
    cities: [
      'São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza', 'Belo Horizonte',
      'Manaus', 'Curitiba', 'Recife', 'Porto Alegre', 'Belém', 'Goiânia'
    ]
  },
  {
    code: 'CA',
    name: 'Canadá',
    cities: [
      'Toronto', 'Montreal', 'Vancouver', 'Calgary', 'Edmonton', 'Ottawa',
      'Winnipeg', 'Quebec City', 'Hamilton', 'Halifax'
    ]
  },
  {
    code: 'CL',
    name: 'Chile',
    cities: [
      'Santiago', 'Valparaíso', 'Concepción', 'La Serena', 'Antofagasta', 'Temuco',
      'Rancagua', 'Talca', 'Arica', 'Chillán'
    ]
  },
  {
    code: 'CO',
    name: 'Colombia',
    cities: [
      'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Cúcuta',
      'Soledad', 'Ibagué', 'Bucaramanga', 'Soacha', 'Santa Marta', 'Villavicencio',
      'Valledupar', 'Pereira', 'Montería', 'Manizales', 'Pasto', 'Neiva'
    ]
  },
  {
    code: 'CR',
    name: 'Costa Rica',
    cities: [
      'San José', 'Cartago', 'Puntarenas', 'Heredia', 'Alajuela', 'Limón'
    ]
  },
  {
    code: 'CU',
    name: 'Cuba',
    cities: [
      'La Habana', 'Santiago de Cuba', 'Camagüey', 'Holguín', 'Santa Clara',
      'Guantánamo', 'Bayamo', 'Las Tunas'
    ]
  },
  {
    code: 'DO',
    name: 'República Dominicana',
    cities: [
      'Santo Domingo', 'Santiago', 'Puerto Plata', 'San Pedro de Macorís',
      'La Romana', 'San Francisco de Macorís'
    ]
  },
  {
    code: 'EC',
    name: 'Ecuador',
    cities: [
      'Quito', 'Guayaquil', 'Cuenca', 'Santo Domingo', 'Machala', 'Durán',
      'Manta', 'Portoviejo', 'Ambato', 'Riobamba'
    ]
  },
  {
    code: 'SV',
    name: 'El Salvador',
    cities: [
      'San Salvador', 'Soyapango', 'Santa Ana', 'San Miguel', 'Mejicanos'
    ]
  },
  {
    code: 'GT',
    name: 'Guatemala',
    cities: [
      'Ciudad de Guatemala', 'Mixco', 'Villa Nueva', 'Petapa', 'Quetzaltenango',
      'Villa Canales', 'Escuintla'
    ]
  },
  {
    code: 'HT',
    name: 'Haití',
    cities: [
      'Puerto Príncipe', 'Cabo Haitiano', 'Gonaïves', 'Les Cayes'
    ]
  },
  {
    code: 'HN',
    name: 'Honduras',
    cities: [
      'Tegucigalpa', 'San Pedro Sula', 'Choloma', 'La Ceiba', 'El Progreso'
    ]
  },
  {
    code: 'JM',
    name: 'Jamaica',
    cities: [
      'Kingston', 'Spanish Town', 'Portmore', 'Montego Bay', 'May Pen'
    ]
  },
  {
    code: 'MX',
    name: 'México',
    cities: [
      'Ciudad de México', 'Guadalajara', 'Monterrey', 'Puebla', 'Tijuana', 'León',
      'Juárez', 'Torreón', 'Querétaro', 'San Luis Potosí', 'Mérida', 'Mexicali',
      'Aguascalientes', 'Cuernavaca', 'Saltillo', 'Hermosillo', 'Culiacán'
    ]
  },
  {
    code: 'NI',
    name: 'Nicaragua',
    cities: [
      'Managua', 'León', 'Masaya', 'Matagalpa', 'Chinandega', 'Granada'
    ]
  },
  {
    code: 'PA',
    name: 'Panamá',
    cities: [
      'Ciudad de Panamá', 'San Miguelito', 'Tocumen', 'David', 'Arraiján', 'Colón'
    ]
  },
  {
    code: 'PY',
    name: 'Paraguay',
    cities: [
      'Asunción', 'Ciudad del Este', 'San Lorenzo', 'Luque', 'Capiatá',
      'Lambaré', 'Fernando de la Mora'
    ]
  },
  {
    code: 'PE',
    name: 'Perú',
    cities: [
      'Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Huancayo', 'Piura',
      'Iquitos', 'Cusco', 'Chimbote', 'Tacna'
    ]
  },
  {
    code: 'PR',
    name: 'Puerto Rico',
    cities: [
      'San Juan', 'Bayamón', 'Carolina', 'Ponce', 'Caguas', 'Guaynabo'
    ]
  },
  {
    code: 'UY',
    name: 'Uruguay',
    cities: [
      'Montevideo', 'Salto', 'Paysandú', 'Las Piedras', 'Rivera', 'Maldonado'
    ]
  },
  {
    code: 'US',
    name: 'Estados Unidos',
    cities: [
      'Nueva York', 'Los Ángeles', 'Chicago', 'Houston', 'Phoenix', 'Filadelfia',
      'San Antonio', 'San Diego', 'Dallas', 'San José', 'Austin', 'Jacksonville',
      'San Francisco', 'Indianapolis', 'Columbus', 'Fort Worth', 'Charlotte', 'Seattle',
      'Denver', 'Washington', 'Boston', 'El Paso', 'Nashville', 'Detroit', 'Oklahoma City',
      'Portland', 'Las Vegas', 'Memphis', 'Louisville', 'Baltimore', 'Milwaukee', 'Miami'
    ]
  },
  {
    code: 'VE',
    name: 'Venezuela',
    cities: [
      'Caracas', 'Maracaibo', 'Valencia', 'Barquisimeto', 'Maracay', 'Ciudad Guayana',
      'San Cristóbal', 'Maturín', 'Ciudad Bolívar', 'Cumaná'
    ]
  }
];

// Función para obtener ciudades por país
export const getCitiesByCountry = (countryName: string): string[] => {
  const country = AMERICAN_COUNTRIES.find(c => c.name === countryName);
  return country ? country.cities : [];
};

// Función para obtener solo los nombres de países
export const getCountryNames = (): string[] => {
  return AMERICAN_COUNTRIES.map(country => country.name).sort();
};
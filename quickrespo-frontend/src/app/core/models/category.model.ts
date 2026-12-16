export interface Category {
  id: string;
  label: string;
  icon: string;
  color: string;
  isEmergency?: boolean;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'hospital', label: 'Hospital', icon: 'local_hospital', color: '#dc2626', isEmergency: true },
  { id: 'hostel', label: 'Hostel', icon: 'apartment', color: '#0f766e' },
  { id: 'library', label: 'Library', icon: 'local_library', color: '#2563eb' },
  { id: 'mess', label: 'Mess / Canteen', icon: 'restaurant_menu', color: '#d97706' },
  { id: 'pharmacy', label: 'Pharmacy', icon: 'local_pharmacy', color: '#059669' },
  { id: 'atm', label: 'ATM', icon: 'atm', color: '#4f46e5' },
  { id: 'restaurant', label: 'Restaurant', icon: 'restaurant', color: '#ea580c' },
  { id: 'cafe', label: 'Cafe', icon: 'local_cafe', color: '#7c2d12' },
  { id: 'stationery', label: 'Stationery / Xerox', icon: 'print', color: '#7c3aed' },
  { id: 'petrol_pump', label: 'Petrol Pump', icon: 'local_gas_station', color: '#0284c7' },
  { id: 'gym', label: 'Gym', icon: 'fitness_center', color: '#16a34a' },
  { id: 'police', label: 'Police Station', icon: 'local_police', color: '#1d4ed8', isEmergency: true },
];

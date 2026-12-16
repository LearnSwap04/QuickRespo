export interface CategoryConfig {
  id: string;
  label: string;
  icon: string;
  color: string;
  olaTypes: string[];
  keywords: string[];
  osmTags: Array<{ key: string; value: string }>;
  isEmergency?: boolean;
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'hospital',
    label: 'Hospital',
    icon: 'local_hospital',
    color: '#dc2626',
    olaTypes: ['hospital'],
    keywords: ['hospital', 'clinic', 'medical center'],
    osmTags: [
      { key: 'amenity', value: 'hospital' },
      { key: 'amenity', value: 'clinic' },
    ],
    isEmergency: true,
  },
  {
    id: 'hostel',
    label: 'Hostel',
    icon: 'apartment',
    color: '#0f766e',
    olaTypes: ['lodging'],
    keywords: ['hostel', 'pg', 'paying guest', 'student accommodation'],
    osmTags: [
      { key: 'tourism', value: 'hostel' },
      { key: 'building', value: 'dormitory' },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    icon: 'local_library',
    color: '#2563eb',
    olaTypes: ['library'],
    keywords: ['library', 'reading room', 'study center'],
    osmTags: [{ key: 'amenity', value: 'library' }],
  },
  {
    id: 'mess',
    label: 'Mess / Canteen',
    icon: 'restaurant_menu',
    color: '#d97706',
    olaTypes: ['restaurant'],
    keywords: ['mess', 'canteen', 'tiffin', 'dhaba'],
    osmTags: [
      { key: 'amenity', value: 'canteen' },
      { key: 'amenity', value: 'food_court' },
    ],
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy',
    icon: 'local_pharmacy',
    color: '#059669',
    olaTypes: ['pharmacy'],
    keywords: ['pharmacy', 'medical store', 'chemist'],
    osmTags: [{ key: 'amenity', value: 'pharmacy' }],
  },
  {
    id: 'atm',
    label: 'ATM',
    icon: 'atm',
    color: '#4f46e5',
    olaTypes: ['atm'],
    keywords: ['atm', 'cash'],
    osmTags: [{ key: 'amenity', value: 'atm' }],
  },
  {
    id: 'restaurant',
    label: 'Restaurant',
    icon: 'restaurant',
    color: '#ea580c',
    olaTypes: ['restaurant'],
    keywords: ['restaurant', 'eatery', 'dining'],
    osmTags: [{ key: 'amenity', value: 'restaurant' }],
  },
  {
    id: 'cafe',
    label: 'Cafe',
    icon: 'local_cafe',
    color: '#7c2d12',
    olaTypes: ['cafe'],
    keywords: ['cafe', 'coffee', 'tea'],
    osmTags: [{ key: 'amenity', value: 'cafe' }],
  },
  {
    id: 'stationery',
    label: 'Stationery / Xerox',
    icon: 'print',
    color: '#7c3aed',
    olaTypes: ['book_store'],
    keywords: ['stationery', 'xerox', 'photocopy', 'print'],
    osmTags: [
      { key: 'shop', value: 'stationery' },
      { key: 'shop', value: 'copyshop' },
      { key: 'shop', value: 'books' },
    ],
  },
  {
    id: 'petrol_pump',
    label: 'Petrol Pump',
    icon: 'local_gas_station',
    color: '#0284c7',
    olaTypes: ['gas_station'],
    keywords: ['petrol pump', 'fuel', 'gas station'],
    osmTags: [{ key: 'amenity', value: 'fuel' }],
  },
  {
    id: 'gym',
    label: 'Gym',
    icon: 'fitness_center',
    color: '#16a34a',
    olaTypes: ['gym'],
    keywords: ['gym', 'fitness'],
    osmTags: [{ key: 'leisure', value: 'fitness_centre' }],
  },
  {
    id: 'police',
    label: 'Police Station',
    icon: 'local_police',
    color: '#1d4ed8',
    olaTypes: ['police'],
    keywords: ['police station', 'police'],
    osmTags: [{ key: 'amenity', value: 'police' }],
    isEmergency: true,
  },
];

const categoryLookup = new Map<string, CategoryConfig>(
  CATEGORIES.map((cat) => [cat.id, cat])
);

export function getCategoryConfig(categoryId: string): CategoryConfig | undefined {
  return categoryLookup.get(categoryId.toLowerCase());
}

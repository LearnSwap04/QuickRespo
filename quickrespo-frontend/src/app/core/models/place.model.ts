export interface Place {
  id: string;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  phone: string | null;
  rating: number | null;
  openNow: boolean | null;
}

export interface NearbyPlacesResponse {
  places: Place[];
  total: number;
  category: string;
  radiusMeters: number;
}

export interface GeocodedLocation {
  label: string;
  lat: number;
  lng: number;
}

export interface SearchHistoryItem {
  _id: string;
  category: string;
  radiusKm: number;
  lat: number;
  lng: number;
  createdAt: string;
}

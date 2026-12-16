import { Injectable, signal } from '@angular/core';

export interface Coordinates {
  lat: number;
  lng: number;
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  readonly coords = signal<Coordinates | null>(null);
  readonly locationLabel = signal<string>('Detecting location...');
  readonly isDetecting = signal<boolean>(false);
  readonly permissionDenied = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  detectCurrentLocation(): Promise<Coordinates> {
    this.isDetecting.set(true);
    this.errorMessage.set(null);
    this.permissionDenied.set(false);

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        this.isDetecting.set(false);
        this.permissionDenied.set(true);
        this.locationLabel.set('Geolocation unsupported');
        this.errorMessage.set('Your browser does not support geolocation. Enter your area manually.');
        reject(new Error('Geolocation unsupported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: Coordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          this.coords.set(coords);
          this.locationLabel.set('Current GPS Location');
          this.isDetecting.set(false);
          resolve(coords);
        },
        (error) => {
          this.isDetecting.set(false);
          this.permissionDenied.set(error.code === error.PERMISSION_DENIED);
          this.locationLabel.set('Location unavailable');
          const message =
            error.code === error.PERMISSION_DENIED
              ? 'Location permission denied. Search for your campus or area below.'
              : 'Unable to detect your location. Try searching manually.';
          this.errorMessage.set(message);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  }

  setManualLocation(lat: number, lng: number, label: string): void {
    this.coords.set({ lat, lng });
    this.locationLabel.set(label);
    this.permissionDenied.set(false);
    this.errorMessage.set(null);
  }
}

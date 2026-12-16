import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  input,
  output,
} from '@angular/core';
import * as maplibregl from 'maplibre-gl';
import { Place } from '../../../core/models/place.model';
import { Coordinates } from '../../../core/services/location.service';

const OSM_RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

@Component({
  selector: 'app-map-view',
  standalone: true,
  template: `<div #mapContainer class="map-canvas" aria-label="Nearby places map"></div>`,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
    .map-canvas {
      width: 100%;
      height: 100%;
      min-height: 360px;
      border-radius: var(--qr-radius);
      overflow: hidden;
      border: 1px solid var(--qr-border);
    }
  `],
})
export class MapViewComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer', { static: true })
  mapContainer!: ElementRef<HTMLDivElement>;

  readonly userCoords = input<Coordinates | null>(null);
  readonly places = input<Place[]>([]);
  readonly selectedPlaceId = input<string | null>(null);
  readonly markerColor = input<string>('#0f766e');

  readonly placeSelected = output<Place>();

  private map: maplibregl.Map | null = null;
  private userMarker: maplibregl.Marker | null = null;
  private placeMarkers: maplibregl.Marker[] = [];

  ngAfterViewInit(): void {
    const coords = this.userCoords() ?? { lat: 18.5204, lng: 73.8567 };
    this.map = new maplibregl.Map({
      container: this.mapContainer.nativeElement,
      style: OSM_RASTER_STYLE,
      center: [coords.lng, coords.lat],
      zoom: 14,
    });

    this.map.addControl(new maplibregl.NavigationControl(), 'top-right');
    this.map.on('load', () => {
      this.renderMarkers();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.map) return;
    if (changes['userCoords'] || changes['places'] || changes['selectedPlaceId'] || changes['markerColor']) {
      this.renderMarkers();
    }
  }

  ngOnDestroy(): void {
    this.clearPlaceMarkers();
    this.userMarker?.remove();
    this.map?.remove();
    this.map = null;
  }

  private renderMarkers(): void {
    if (!this.map) return;

    const coords = this.userCoords();
    if (coords) {
      if (this.userMarker) {
        this.userMarker.setLngLat([coords.lng, coords.lat]);
      } else {
        const el = document.createElement('div');
        el.style.width = '18px';
        el.style.height = '18px';
        el.style.borderRadius = '50%';
        el.style.background = '#0f766e';
        el.style.border = '3px solid #ffffff';
        el.style.boxShadow = '0 0 0 6px rgba(15, 118, 110, 0.25)';
        el.title = 'Your Location';

        this.userMarker = new maplibregl.Marker({ element: el })
          .setLngLat([coords.lng, coords.lat])
          .addTo(this.map);
      }
    }

    this.clearPlaceMarkers();

    const placesList = this.places();
    const bounds = new maplibregl.LngLatBounds();
    if (coords) {
      bounds.extend([coords.lng, coords.lat]);
    }

    for (const place of placesList) {
      const isSelected = place.id === this.selectedPlaceId();
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', place.name);
      el.style.width = isSelected ? '30px' : '22px';
      el.style.height = isSelected ? '30px' : '22px';
      el.style.borderRadius = '50%';
      el.style.background = isSelected ? '#dc2626' : this.markerColor();
      el.style.border = '2.5px solid #ffffff';
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.28)';
      el.style.cursor = 'pointer';
      el.style.padding = '0';
      el.title = place.name;

      el.addEventListener('click', () => {
        this.placeSelected.emit(place);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.lng, place.lat])
        .addTo(this.map);

      this.placeMarkers.push(marker);
      bounds.extend([place.lng, place.lat]);
    }

    if (placesList.length > 0) {
      this.map.fitBounds(bounds, { padding: 56, maxZoom: 15, duration: 500 });
    } else if (coords) {
      this.map.flyTo({ center: [coords.lng, coords.lat], zoom: 14, duration: 500 });
    }
  }

  private clearPlaceMarkers(): void {
    for (const m of this.placeMarkers) {
      m.remove();
    }
    this.placeMarkers = [];
  }
}

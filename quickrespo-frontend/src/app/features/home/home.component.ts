import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Category, DEFAULT_CATEGORIES } from '../../core/models/category.model';
import { GeocodedLocation, Place } from '../../core/models/place.model';
import { LocationService } from '../../core/services/location.service';
import { PlacesService } from '../../core/services/places.service';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { MapViewComponent } from '../places/map-view/map-view.component';
import { PlaceDetailComponent } from '../places/place-detail/place-detail.component';
import { PlaceListComponent } from '../places/place-list/place-list.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    NavbarComponent,
    MapViewComponent,
    PlaceListComponent,
    PlaceDetailComponent,
  ],
  template: `
    <app-navbar />

    <main class="home-container">
      <!-- Location & Emergency Bar -->
      <section class="top-bar">
        <div class="location-card">
          <div class="location-status">
            <mat-icon [class.denied]="locationService.permissionDenied()">
              {{ locationService.permissionDenied() ? 'location_off' : 'my_location' }}
            </mat-icon>
            <div>
              <span class="loc-title">{{ locationService.locationLabel() }}</span>
              @if (locationService.errorMessage()) {
                <p class="loc-error">{{ locationService.errorMessage() }}</p>
              }
            </div>
            <button
              mat-stroked-button
              type="button"
              (click)="detectLocation()"
              [disabled]="locationService.isDetecting()"
            >
              <mat-icon>gps_fixed</mat-icon>
              Use GPS
            </button>
          </div>

          <div class="manual-search">
            <input
              type="text"
              class="manual-input"
              [(ngModel)]="manualQuery"
              placeholder="Or search campus / area manually (e.g. Shivajinagar, Pune)"
              aria-label="Search area manually"
              (keydown.enter)="searchManualLocation()"
            />
            <button
              mat-flat-button
              color="primary"
              type="button"
              (click)="searchManualLocation()"
              [disabled]="geocoding()"
            >
              @if (geocoding()) {
                <mat-spinner diameter="18"></mat-spinner>
              } @else {
                <span>Set Area</span>
              }
            </button>
          </div>

          @if (geocodeResults().length > 0) {
            <div class="geocode-dropdown" role="listbox" aria-label="Matching locations">
              @for (loc of geocodeResults(); track loc.label) {
                <button
                  type="button"
                  class="geocode-option"
                  (click)="selectManualLocation(loc)"
                >
                  <mat-icon>place</mat-icon>
                  <span>{{ loc.label }}</span>
                </button>
              }
            </div>
          }
        </div>

        <button
          mat-flat-button
          type="button"
          class="emergency-btn"
          (click)="findNearestHospital()"
          [disabled]="loading()"
        >
          <mat-icon>local_hospital</mat-icon>
          <div class="emergency-text">
            <strong>Nearest Hospital</strong>
            <span>1-tap 5 km emergency search</span>
          </div>
        </button>
      </section>

      <!-- Category & Radius Controls -->
      <section class="controls-section">
        <div class="section-header">
          <h2>What do you need nearby?</h2>
          <div class="radius-group" role="group" aria-label="Search radius">
            <span class="radius-label">Radius:</span>
            @for (km of radiusOptions; track km) {
              <button
                type="button"
                class="radius-chip"
                [class.active]="selectedRadiusKm() === km"
                (click)="selectRadius(km)"
              >
                {{ km }} km
              </button>
            }
          </div>
        </div>

        <div class="category-grid" role="radiogroup" aria-label="Essential categories">
          @for (cat of categories(); track cat.id) {
            <button
              type="button"
              class="category-chip"
              [class.active]="selectedCategoryId() === cat.id"
              [style.--cat-color]="cat.color"
              (click)="selectCategory(cat.id)"
            >
              <mat-icon>{{ cat.icon }}</mat-icon>
              <span>{{ cat.label }}</span>
            </button>
          }
        </div>
      </section>

      <!-- Selected Place Detail -->
      @if (selectedPlace()) {
        <section class="detail-wrap">
          <app-place-detail
            [place]="selectedPlace()"
            (closed)="selectedPlace.set(null)"
          />
        </section>
      }

      <!-- Results: List + Map -->
      <section class="results-grid">
        <div class="list-pane">
          <div class="results-header">
            <h3>
              {{ selectedCategoryLabel() }} within {{ selectedRadiusKm() }} km
              @if (!loading()) {
                <span class="count-badge">{{ places().length }}</span>
              }
            </h3>
            <button mat-button color="primary" type="button" (click)="searchPlaces()" [disabled]="loading()">
              <mat-icon>refresh</mat-icon>
              Refresh
            </button>
          </div>

          <app-place-list
            [places]="places()"
            [loading]="loading()"
            [errorMessage]="errorMessage()"
            [selectedPlaceId]="selectedPlace()?.id ?? null"
            [categoryLabel]="selectedCategoryLabel()"
            [radiusKm]="selectedRadiusKm()"
            (placeSelected)="onSelectPlace($event)"
          />
        </div>

        <div class="map-pane">
          <app-map-view
            [userCoords]="locationService.coords()"
            [places]="places()"
            [selectedPlaceId]="selectedPlace()?.id ?? null"
            [markerColor]="selectedCategoryColor()"
            (placeSelected)="onSelectPlace($event)"
          />
        </div>
      </section>
    </main>
  `,
  styles: [`
    .home-container {
      max-width: 1320px;
      margin: 0 auto;
      padding: 18px 20px 36px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .top-bar {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 14px;
      align-items: stretch;
    }
    .location-card {
      position: relative;
      background: var(--qr-surface);
      border: 1px solid var(--qr-border);
      border-radius: var(--qr-radius);
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .location-status {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .location-status mat-icon {
      color: var(--qr-primary);
    }
    .location-status mat-icon.denied {
      color: var(--qr-emergency);
    }
    .location-status > div {
      flex: 1;
    }
    .loc-title {
      font-weight: 600;
      font-size: 0.95rem;
    }
    .loc-error {
      margin: 2px 0 0;
      font-size: 0.82rem;
      color: var(--qr-emergency);
    }
    .manual-search {
      display: flex;
      gap: 8px;
    }
    .manual-input {
      flex: 1;
      height: 40px;
      padding: 0 12px;
      border: 1px solid var(--qr-border);
      border-radius: 10px;
      background: var(--qr-bg);
      color: var(--qr-text);
      font-size: 0.9rem;
      outline: none;
    }
    .manual-input:focus {
      border-color: var(--qr-primary);
    }
    .geocode-dropdown {
      display: flex;
      flex-direction: column;
      border: 1px solid var(--qr-border);
      border-radius: 10px;
      background: var(--qr-surface);
      overflow: hidden;
    }
    .geocode-option {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border: 0;
      background: transparent;
      color: var(--qr-text);
      text-align: left;
      cursor: pointer;
      font-size: 0.86rem;
    }
    .geocode-option:hover {
      background: var(--qr-primary-soft);
    }
    .emergency-btn {
      background: var(--qr-emergency) !important;
      color: #fff !important;
      border-radius: var(--qr-radius) !important;
      padding: 14px 20px !important;
      height: auto !important;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: 0 4px 14px rgba(220, 38, 38, 0.25);
    }
    .emergency-text {
      display: flex;
      flex-direction: column;
      text-align: left;
      line-height: 1.25;
    }
    .emergency-text span {
      font-size: 0.78rem;
      opacity: 0.92;
      font-weight: 400;
    }
    .controls-section {
      background: var(--qr-surface);
      border: 1px solid var(--qr-border);
      border-radius: var(--qr-radius);
      padding: 16px;
    }
    .section-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .section-header h2 {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 700;
    }
    .radius-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .radius-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--qr-text-muted);
      margin-right: 4px;
    }
    .radius-chip {
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid var(--qr-border);
      background: var(--qr-bg);
      color: var(--qr-text);
      font-size: 0.83rem;
      font-weight: 600;
      cursor: pointer;
    }
    .radius-chip.active {
      background: var(--qr-primary);
      border-color: var(--qr-primary);
      color: #fff;
    }
    .category-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
      gap: 10px;
    }
    .category-chip {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 11px 12px;
      border-radius: 12px;
      border: 1.5px solid var(--qr-border);
      background: var(--qr-bg);
      color: var(--qr-text);
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
      text-align: left;
    }
    .category-chip mat-icon {
      color: var(--cat-color, var(--qr-primary));
      font-size: 20px;
      width: 20px;
      height: 20px;
      flex-shrink: 0;
    }
    .category-chip.active {
      border-color: var(--cat-color, var(--qr-primary));
      background: var(--qr-primary-soft);
      box-shadow: 0 2px 8px rgba(15, 118, 110, 0.12);
    }
    .results-grid {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 18px;
      align-items: start;
    }
    .results-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .results-header h3 {
      margin: 0;
      font-size: 1.02rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .count-badge {
      padding: 2px 9px;
      border-radius: 999px;
      background: var(--qr-primary-soft);
      color: var(--qr-primary);
      font-size: 0.8rem;
    }
    .map-pane {
      position: sticky;
      top: 76px;
      height: 540px;
    }
    @media (max-width: 960px) {
      .top-bar {
        grid-template-columns: 1fr;
      }
      .results-grid {
        grid-template-columns: 1fr;
      }
      .map-pane {
        position: static;
        height: 360px;
        order: -1;
      }
    }
  `],
})
export class HomeComponent implements OnInit {
  readonly locationService = inject(LocationService);
  private readonly placesService = inject(PlacesService);

  readonly categories = signal<Category[]>(DEFAULT_CATEGORIES);
  readonly selectedCategoryId = signal<string>('hospital');
  readonly selectedRadiusKm = signal<number>(3);
  readonly radiusOptions = [1, 3, 5, 10, 15];

  readonly places = signal<Place[]>([]);
  readonly selectedPlace = signal<Place | null>(null);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  manualQuery = '';
  readonly geocoding = signal<boolean>(false);
  readonly geocodeResults = signal<GeocodedLocation[]>([]);

  readonly selectedCategoryLabel = computed(() => {
    const found = this.categories().find((c) => c.id === this.selectedCategoryId());
    return found?.label || 'Places';
  });

  readonly selectedCategoryColor = computed(() => {
    const found = this.categories().find((c) => c.id === this.selectedCategoryId());
    return found?.color || '#0f766e';
  });

  ngOnInit(): void {
    this.placesService.getCategories().subscribe({
      next: (cats) => {
        if (cats.length > 0) this.categories.set(cats);
      },
      error: () => {
        // Keep DEFAULT_CATEGORIES fallback
      },
    });
    this.detectLocation();
  }

  async detectLocation(): Promise<void> {
    try {
      await this.locationService.detectCurrentLocation();
      this.searchPlaces();
    } catch {
      // LocationService sets permissionDenied / errorMessage for UI fallback
    }
  }

  searchManualLocation(): void {
    const q = this.manualQuery.trim();
    if (q.length < 2) return;

    this.geocoding.set(true);
    this.placesService.geocode(q).subscribe({
      next: (locs) => {
        this.geocoding.set(false);
        this.geocodeResults.set(locs);
        if (locs.length === 1) {
          this.selectManualLocation(locs[0]);
        }
      },
      error: () => {
        this.geocoding.set(false);
      },
    });
  }

  selectManualLocation(loc: GeocodedLocation): void {
    this.locationService.setManualLocation(loc.lat, loc.lng, loc.label);
    this.geocodeResults.set([]);
    this.manualQuery = loc.label;
    this.searchPlaces();
  }

  selectCategory(categoryId: string): void {
    this.selectedCategoryId.set(categoryId);
    this.selectedPlace.set(null);
    this.searchPlaces();
  }

  selectRadius(km: number): void {
    this.selectedRadiusKm.set(km);
    this.selectedPlace.set(null);
    this.searchPlaces();
  }

  findNearestHospital(): void {
    this.selectedCategoryId.set('hospital');
    this.selectedRadiusKm.set(5);
    this.selectedPlace.set(null);
    this.searchPlaces(true);
  }

  searchPlaces(selectFirst = false): void {
    const coords = this.locationService.coords();
    if (!coords) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    this.placesService
      .searchNearby(
        coords.lat,
        coords.lng,
        this.selectedCategoryId(),
        this.selectedRadiusKm() * 1000
      )
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          this.places.set(res.places);
          if (selectFirst && res.places.length > 0) {
            this.selectedPlace.set(res.places[0]);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.message || 'Failed to fetch nearby places');
        },
      });
  }

  onSelectPlace(place: Place): void {
    this.selectedPlace.set(place);
  }
}

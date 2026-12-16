import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Place } from '../../../core/models/place.model';
import { DistancePipe } from '../../../shared/pipes/distance.pipe';

@Component({
  selector: 'app-place-list',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DistancePipe],
  template: `
    @if (loading()) {
      <div class="skeleton-stack" aria-label="Loading nearby places">
        @for (item of [1, 2, 3, 4]; track item) {
          <div class="skeleton-card">
            <div class="sk-line wide"></div>
            <div class="sk-line medium"></div>
            <div class="sk-line short"></div>
          </div>
        }
      </div>
    } @else if (errorMessage()) {
      <div class="state-box error">
        <mat-icon>cloud_off</mat-icon>
        <h3>Could not load places</h3>
        <p>{{ errorMessage() }}</p>
      </div>
    } @else if (places().length === 0) {
      <div class="state-box">
        <mat-icon>location_searching</mat-icon>
        <h3>No {{ categoryLabel().toLowerCase() }} found within {{ radiusKm() }} km</h3>
        <p>Try selecting a bigger radius or a different category.</p>
      </div>
    } @else {
      <div class="place-stack">
        @for (place of places(); track place.id) {
          <article
            class="place-card"
            [class.selected]="place.id === selectedPlaceId()"
            (click)="placeSelected.emit(place)"
            tabindex="0"
            (keydown.enter)="placeSelected.emit(place)"
          >
            <div class="place-top">
              <div>
                <h3>{{ place.name }}</h3>
                <p class="address">{{ place.address }}</p>
              </div>
              <span class="distance-pill">{{ place.distanceMeters | distance }}</span>
            </div>

            <div class="meta-row">
              @if (place.openNow !== null) {
                <span class="status-pill" [class.open]="place.openNow" [class.closed]="!place.openNow">
                  {{ place.openNow ? 'Open now' : 'Closed' }}
                </span>
              }
              @if (place.rating !== null) {
                <span class="rating-pill">
                  <mat-icon>star</mat-icon>
                  {{ place.rating.toFixed(1) }}
                </span>
              }
            </div>

            <div class="actions-row" (click)="$event.stopPropagation()">
              @if (place.phone) {
                <a mat-stroked-button [href]="'tel:' + place.phone" class="action-btn">
                  <mat-icon>call</mat-icon>
                  Call
                </a>
              }
              <a
                mat-flat-button
                color="primary"
                class="action-btn"
                [href]="directionsUrl(place)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <mat-icon>directions</mat-icon>
                Get Directions
              </a>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    .place-stack, .skeleton-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .place-card {
      background: var(--qr-surface);
      border: 1.5px solid var(--qr-border);
      border-radius: var(--qr-radius);
      padding: 16px;
      cursor: pointer;
      transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
    }
    .place-card:hover {
      border-color: var(--qr-primary);
      box-shadow: var(--qr-shadow);
    }
    .place-card.selected {
      border-color: var(--qr-primary);
      background: var(--qr-primary-soft);
    }
    .place-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    h3 {
      margin: 0 0 4px;
      font-size: 1rem;
      font-weight: 700;
    }
    .address {
      margin: 0;
      font-size: 0.86rem;
      color: var(--qr-text-muted);
      line-height: 1.4;
    }
    .distance-pill {
      flex-shrink: 0;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      background: var(--qr-primary-soft);
      color: var(--qr-primary);
    }
    .meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
    }
    .status-pill {
      font-size: 0.76rem;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
    }
    .status-pill.open {
      background: #dcfce7;
      color: #166534;
    }
    .status-pill.closed {
      background: #fee2e2;
      color: #991b1b;
    }
    .rating-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #b45309;
    }
    .rating-pill mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .actions-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    .action-btn {
      border-radius: 10px;
      font-size: 0.85rem;
    }
    .state-box {
      text-align: center;
      padding: 36px 20px;
      background: var(--qr-surface);
      border: 1px dashed var(--qr-border);
      border-radius: var(--qr-radius);
    }
    .state-box mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: var(--qr-text-muted);
      margin-bottom: 8px;
    }
    .state-box.error mat-icon {
      color: var(--qr-emergency);
    }
    .state-box h3 {
      margin: 0 0 6px;
    }
    .state-box p {
      margin: 0;
      color: var(--qr-text-muted);
      font-size: 0.9rem;
    }
    .skeleton-card {
      background: var(--qr-surface);
      border: 1px solid var(--qr-border);
      border-radius: var(--qr-radius);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sk-line {
      height: 14px;
      border-radius: 6px;
      background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
      background-size: 200% 100%;
      animation: shimmer 1.2s infinite;
    }
    .sk-line.wide { width: 70%; height: 18px; }
    .sk-line.medium { width: 90%; }
    .sk-line.short { width: 40%; }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `],
})
export class PlaceListComponent {
  readonly places = input<Place[]>([]);
  readonly loading = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly selectedPlaceId = input<string | null>(null);
  readonly categoryLabel = input<string>('Places');
  readonly radiusKm = input<number>(3);

  readonly placeSelected = output<Place>();

  directionsUrl(place: Place): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  }
}

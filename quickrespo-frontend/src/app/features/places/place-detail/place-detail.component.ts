import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Place } from '../../../core/models/place.model';
import { DistancePipe } from '../../../shared/pipes/distance.pipe';

@Component({
  selector: 'app-place-detail',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DistancePipe],
  template: `
    @if (place(); as p) {
      <div class="detail-sheet" role="dialog" aria-label="Place details">
        <div class="detail-header">
          <div>
            <span class="category-tag">{{ p.category }}</span>
            <h2>{{ p.name }}</h2>
          </div>
          <button mat-icon-button type="button" (click)="closed.emit()" aria-label="Close details">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <p class="detail-address">
          <mat-icon>place</mat-icon>
          <span>{{ p.address }}</span>
        </p>

        <div class="detail-stats">
          <span class="stat-chip">
            <mat-icon>near_me</mat-icon>
            {{ p.distanceMeters | distance }} away
          </span>
          @if (p.rating !== null) {
            <span class="stat-chip">
              <mat-icon>star</mat-icon>
              {{ p.rating.toFixed(1) }} rating
            </span>
          }
          @if (p.openNow !== null) {
            <span class="stat-chip">
              <mat-icon>schedule</mat-icon>
              {{ p.openNow ? 'Open now' : 'Closed' }}
            </span>
          }
        </div>

        <div class="detail-actions">
          @if (p.phone) {
            <a mat-stroked-button color="warn" [href]="'tel:' + p.phone">
              <mat-icon>call</mat-icon>
              Call {{ p.phone }}
            </a>
          }
          <a
            mat-flat-button
            color="primary"
            [href]="'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng"
            target="_blank"
            rel="noopener noreferrer"
          >
            <mat-icon>directions</mat-icon>
            Get Directions
          </a>
        </div>
      </div>
    }
  `,
  styles: [`
    .detail-sheet {
      background: var(--qr-surface);
      border: 1.5px solid var(--qr-primary);
      border-radius: 16px;
      padding: 18px;
      box-shadow: var(--qr-shadow);
    }
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .category-tag {
      display: inline-block;
      text-transform: uppercase;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: var(--qr-primary);
      margin-bottom: 4px;
    }
    h2 {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 700;
    }
    .detail-address {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 10px 0;
      color: var(--qr-text-muted);
      font-size: 0.92rem;
    }
    .detail-address mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .detail-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
    }
    .stat-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 8px;
      background: var(--qr-bg);
      border: 1px solid var(--qr-border);
      font-size: 0.82rem;
      font-weight: 600;
    }
    .stat-chip mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
  `],
})
export class PlaceDetailComponent {
  readonly place = input<Place | null>(null);
  readonly closed = output<void>();
}

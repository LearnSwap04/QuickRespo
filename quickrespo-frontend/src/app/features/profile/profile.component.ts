import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { SearchHistoryItem } from '../../core/models/place.model';
import { AuthService } from '../../core/services/auth.service';
import { PlacesService } from '../../core/services/places.service';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    NavbarComponent,
  ],
  template: `
    <app-navbar />

    <main class="profile-container">
      <div class="back-row">
        <a mat-button routerLink="/home">
          <mat-icon>arrow_back</mat-icon>
          Back to Search
        </a>
      </div>

      <section class="profile-card">
        <h1>Student Profile</h1>
        <form [formGroup]="form" (ngSubmit)="save()" class="profile-form">
          <mat-form-field appearance="outline">
            <mat-label>Full Name</mat-label>
            <input matInput formControlName="name" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>College / University</mat-label>
            <input matInput formControlName="college" />
          </mat-form-field>

          @if (statusMessage()) {
            <p class="status-msg">{{ statusMessage() }}</p>
          }

          <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Saving...' : 'Save Changes' }}
          </button>
        </form>
      </section>

      <section class="profile-card">
        <h2>Recent Searches</h2>
        @if (history().length === 0) {
          <p class="empty-msg">No recent searches yet.</p>
        } @else {
          <ul class="history-list">
            @for (item of history(); track item._id) {
              <li>
                <span class="cat-name">{{ item.category }}</span>
                <span class="radius-text">{{ item.radiusKm }} km radius</span>
              </li>
            }
          </ul>
        }
      </section>
    </main>
  `,
  styles: [`
    .profile-container {
      max-width: 680px;
      margin: 0 auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .profile-card {
      background: var(--qr-surface);
      border: 1px solid var(--qr-border);
      border-radius: var(--qr-radius);
      padding: 22px;
    }
    h1, h2 {
      margin: 0 0 16px;
      font-size: 1.2rem;
    }
    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .status-msg {
      margin: 0 0 8px;
      color: var(--qr-primary);
      font-weight: 600;
      font-size: 0.9rem;
    }
    .empty-msg {
      color: var(--qr-text-muted);
      margin: 0;
    }
    .history-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .history-list li {
      display: flex;
      justify-content: space-between;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--qr-bg);
      border: 1px solid var(--qr-border);
    }
    .cat-name {
      text-transform: capitalize;
      font-weight: 600;
    }
    .radius-text {
      color: var(--qr-text-muted);
      font-size: 0.88rem;
    }
  `],
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly placesService = inject(PlacesService);

  readonly saving = signal(false);
  readonly statusMessage = signal<string | null>(null);
  readonly history = signal<SearchHistoryItem[]>([]);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    college: [''],
  });

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.form.patchValue({
        name: user.name,
        college: user.college || '',
      });
    }

    this.placesService.getSearchHistory().subscribe({
      next: (items) => this.history.set(items),
      error: () => {},
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.statusMessage.set(null);

    const { name, college } = this.form.getRawValue();
    this.authService
      .updateProfile({ name: name!.trim(), college: college?.trim() || undefined })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.statusMessage.set('Profile updated.');
        },
        error: () => {
          this.saving.set(false);
          this.statusMessage.set('Failed to update profile.');
        },
      });
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../core/services/auth.service';
import { StorageService } from '../../../core/services/storage.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <header class="navbar">
      <a routerLink="/home" class="brand">
        <span class="brand-icon">
          <mat-icon>emergency_share</mat-icon>
        </span>
        <span class="brand-text">
          <span class="brand-name">QuickRespo</span>
          <span class="brand-slogan">Help is closer than you think.</span>
        </span>
      </a>

      <div class="nav-actions">
        <button
          mat-icon-button
          type="button"
          (click)="toggleTheme()"
          [matTooltip]="darkMode() ? 'Light mode' : 'Dark mode'"
          aria-label="Toggle color theme"
        >
          <mat-icon>{{ darkMode() ? 'light_mode' : 'dark_mode' }}</mat-icon>
        </button>

        @if (authService.currentUser(); as user) {
          <a routerLink="/profile" class="user-chip" matTooltip="View profile">
            <mat-icon>account_circle</mat-icon>
            <span class="user-name">{{ user.name }}</span>
          </a>

          <button
            mat-stroked-button
            type="button"
            class="logout-btn"
            (click)="logout()"
            aria-label="Logout"
          >
            <mat-icon>logout</mat-icon>
            <span class="logout-label">Logout</span>
          </button>
        }
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 40;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 20px;
      background: var(--qr-surface);
      border-bottom: 1px solid var(--qr-border);
      box-shadow: 0 1px 8px rgba(15, 23, 42, 0.04);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: inherit;
    }
    .brand-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: var(--qr-primary);
      color: #fff;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
    }
    .brand-name {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 1.15rem;
      line-height: 1.1;
      color: var(--qr-primary);
    }
    .brand-slogan {
      font-size: 0.75rem;
      color: var(--qr-text-muted);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .user-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--qr-primary-soft);
      color: var(--qr-primary);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.88rem;
    }
    .logout-btn {
      border-radius: 10px;
    }
    @media (max-width: 600px) {
      .navbar {
        padding: 10px 12px;
      }
      .brand-slogan,
      .user-name,
      .logout-label {
        display: none;
      }
    }
  `],
})
export class NavbarComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  readonly darkMode = signal(false);

  ngOnInit(): void {
    const isDark = this.storage.isDarkMode();
    this.darkMode.set(isDark);
    document.body.classList.toggle('dark-theme', isDark);
  }

  toggleTheme(): void {
    const next = !this.darkMode();
    this.darkMode.set(next);
    this.storage.setDarkMode(next);
    document.body.classList.toggle('dark-theme', next);
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/login']);
    });
  }
}

import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ConnectivityService } from '../../core/services/connectivity.service';
import { NavigationLoadingService } from '../../core/services/navigation-loading.service';
import { NotificationService } from '../../core/services/notification.service';
import { OutletService } from '../../core/services/outlet.service';
import { OUTLETS, outletLabel } from '../../core/constants/outlets';
import { Outlet } from '../../core/models';

interface NavItem {
  label: string;
  path: string;
  icon: string;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  readonly navLoading = inject(NavigationLoadingService);
  readonly connectivity = inject(ConnectivityService);
  readonly outletService = inject(OutletService);

  readonly user = this.auth.user;
  readonly year = new Date().getFullYear();
  readonly outlets = OUTLETS;
  readonly outletLabel = outletLabel;

  readonly navItems: NavItem[] = [
    { label: 'Bills', path: '/bills', icon: 'bi-receipt' },
    { label: 'Menu', path: '/menu', icon: 'bi-journal-text' },
    { label: 'Dashboard', path: '/dashboard', icon: 'bi-speedometer2' },
    { label: 'Reports', path: '/reports', icon: 'bi-bar-chart-line' },
  ];

  setOutlet(outlet: Outlet): void {
    this.outletService.setOutlet(outlet);
  }

  logout(): void {
    this.auth.logout();
    this.notify.info('You have been signed out.');
    this.router.navigate(['/login']);
  }
}

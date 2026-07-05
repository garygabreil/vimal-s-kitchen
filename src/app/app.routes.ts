import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'bills/:id/print',
    canActivate: [authGuard],
    loadComponent: () => import('./features/bills/bill-print/bill-print').then((m) => m.BillPrint),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'bills' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'menu',
        loadComponent: () => import('./features/menu/menu-list/menu-list').then((m) => m.MenuList),
      },
      {
        path: 'menu/new',
        loadComponent: () => import('./features/menu/menu-form/menu-form').then((m) => m.MenuForm),
      },
      {
        path: 'menu/:id/edit',
        loadComponent: () => import('./features/menu/menu-form/menu-form').then((m) => m.MenuForm),
      },
      {
        path: 'bills',
        loadComponent: () => import('./features/bills/bill-list/bill-list').then((m) => m.BillList),
      },
      {
        path: 'bills/new',
        loadComponent: () => import('./features/bills/bill-form/bill-form').then((m) => m.BillForm),
      },
      {
        path: 'bills/:id/edit',
        loadComponent: () => import('./features/bills/bill-form/bill-form').then((m) => m.BillForm),
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/reports/reports').then((m) => m.Reports),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

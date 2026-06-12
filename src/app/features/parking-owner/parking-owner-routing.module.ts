import { Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';

export const PARKING_OWNER_ROUTES: Routes = [
  {
    path: '',
    canActivate: [AuthGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./parking-owner-dashboard/parking-owner-dashboard.component')
          .then(m => m.ParkingOwnerDashboardComponent),
        title: 'Parking Owner Dashboard'
      },   
      {
        path: 'parking-locations',
        loadComponent: () => import('./parking-location/parking-location.component')
          .then(m => m.ParkingLocationComponent),
        title: 'Manage Parking Location'
      },
      {
        path: 'parking-spaces',
        loadComponent: () => import('./parking-spaces/parking-spaces.component')
          .then(m => m.ParkingSpacesComponent),
        title: 'Manage Parking Spaces'
      },
      {
        path: 'bookings',
        loadComponent: () => import('./bookings/bookings.component')
          .then(m => m.BookingsComponent),
        title: 'Manage Bookings'
      },
      {
        path: 'analytics',
        loadComponent: () => import('./analytics/analytics.component')
          .then(m => m.AnalyticsComponent),
        title: 'Analytics & Reports'
      },
      {
        path: 'settings',
        loadComponent: () => import('./parking-owner-settings/parking-owner-settings.component')
          .then(m => m.ParkingOwnerSettingsComponent),
        title: 'Parking Owner Settings'
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  }
]; 
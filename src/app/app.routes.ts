import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { AuthenticatedLayoutComponent } from './layout/authenticated-layout/authenticated-layout.component';

export const routes: Routes = [
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  
  // Public Auth Routes
  {
    path: 'auth',
    children: [
      { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },
      { path: 'signup', loadComponent: () => import('./features/auth/signup/signup.component').then(m => m.SignupComponent) },
      { path: 'user-register', loadComponent: () => import('./features/auth/user-register/user-register.component').then(m => m.UserRegisterComponent) },
      { path: 'parking-owner-register', loadComponent: () => import('./features/auth/parking-owner-register/parking-owner-register.component').then(m => m.ParkingOwnerRegisterComponent) },
      { path: 'forgot-password', loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },
  
  // Protected Routes with Authenticated Layout
  {
    path: '',
    component: AuthenticatedLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: 'search', loadComponent: () => import('./features/common/search/search.component').then(m => m.SearchComponent) },
      { path: 'bookings', loadComponent: () => import('./features/user/bookings/user-booking.component').then(m => m.UserBookingComponent) },
      
      // Parking Owner Routes
      {
        path: 'parking-owner',
        children: [
          { path: 'dashboard', loadComponent: () => import('./features/parking-owner/parking-owner-dashboard/parking-owner-dashboard.component').then(m => m.ParkingOwnerDashboardComponent) },
          { path: 'parking-spaces', loadComponent: () => import('./features/parking-owner/parking-spaces/parking-spaces.component').then(m => m.ParkingSpacesComponent) },
          { path: 'parking-locations', loadComponent: () => import('./features/parking-owner/parking-location/parking-location.component').then(m => m.ParkingLocationComponent) },
          { path: 'bookings', loadComponent: () => import('./features/parking-owner/bookings/bookings.component').then(m => m.BookingsComponent) },
          { path: 'analytics', loadComponent: () => import('./features/parking-owner/analytics/analytics.component').then(m => m.AnalyticsComponent) },
          { path: 'settings', loadComponent: () => import('./features/parking-owner/parking-owner-settings/parking-owner-settings.component').then(m => m.ParkingOwnerSettingsComponent) },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },  
      // Admin Routes
      {
        path: 'admin',
        loadChildren: () => import('./features/admin/admin-routing-module').then(m => m.AdminRoutingModule)
      },

      // user routes
      {
        path: 'user',
        loadChildren: () => import('./features/user/user-routing.module').then(m => m.UserRoutingModule)
      },
    ]
  },
  
  { path: '**', redirectTo: 'auth/login' }
];

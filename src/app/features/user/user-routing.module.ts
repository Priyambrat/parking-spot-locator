import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { path: 'dashboard', loadComponent: () => import('./dashboard/user-dashboard-component').then(m => m.UserDashboardComponent) },
  { path: 'find-parking', loadComponent: () => import('./find-parking/find-parking.component').then(m => m.FindParkingComponent) }, 
  { path: 'bookings', loadComponent: () => import('./bookings/user-booking.component').then(m => m.UserBookingComponent) },
  { path: 'profile', loadComponent: () => import('./profile/profile.component').then(m => m.UserProfileComponent) },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UserRoutingModule {}

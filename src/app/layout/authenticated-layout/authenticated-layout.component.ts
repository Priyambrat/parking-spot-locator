import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService, User } from '../../core/services/auth.service';
import { ButtonModule } from 'primeng/button';
import { SidebarModule } from 'primeng/sidebar';
import { MenuModule } from 'primeng/menu';
import { AvatarModule } from 'primeng/avatar';
import { DropdownModule } from 'primeng/dropdown';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'app-authenticated-layout',
  standalone: true,
  templateUrl: './authenticated-layout.component.html',
  styleUrls: ['./authenticated-layout.component.scss'],
  imports: [
    CommonModule, 
    RouterModule, 
    ButtonModule, 
    SidebarModule, 
    MenuModule, 
    AvatarModule, 
    DropdownModule
  ]
})
export class AuthenticatedLayoutComponent implements OnInit {
  currentUser: User | null = null;
  sidebarVisible = false;
  menuItems: MenuItem[] = [];

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.auth.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.setupMenuItems();
    });
  }

  private setupMenuItems() {
    if (!this.currentUser) return;

    const isParkingOwner = this.currentUser.role === 'ParkingOwner';
    const isAdmin = this.currentUser.role === 'Admin';

    if (isAdmin) {
      // Admin Menu
      this.menuItems = [
        {
          label: 'Admin Dashboard',
          icon: 'pi pi-home',
          routerLink: '/admin/dashboard'
        },
        {
          label: 'User Management',
          icon: 'pi pi-users',
          routerLink: '/admin/users'
        },
        {
          label: 'Parking Owners',
          icon: 'pi pi-building',
          routerLink: '/admin/parking-owners'
        },
        {
          label: 'System Settings',
          icon: 'pi pi-shield',
          routerLink: '/admin/settings'
        }
      ];
    } else if (isParkingOwner) {
      // Parking Owner Menu
      this.menuItems = [
        {
          label: 'Dashboard',
          icon: 'pi pi-home',
          routerLink: '/parking-owner/dashboard'
        },
        {
          label: 'Parking Locations',
          icon: 'pi pi-car',
          routerLink: '/parking-owner/parking-locations'
        },
        {
          label: 'Parking Spaces',
          icon: 'pi pi-car',
          routerLink: '/parking-owner/parking-spaces'
        },
        {
          label: 'Bookings',
          icon: 'pi pi-calendar',
          routerLink: '/parking-owner/bookings'
        },
        // {
        //   label: 'Analytics',
        //   icon: 'pi pi-chart-bar',
        //   routerLink: '/parking-owner/analytics'
        // },
        {
          label: 'Settings',
          icon: 'pi pi-cog',
          routerLink: '/parking-owner/settings'
        }
      ];
    } else {
      // Regular User Menu
      this.menuItems = [
        {
          label: 'Dashboard',
          icon: 'pi pi-home',
          routerLink: 'user/dashboard'
        },
        {
          label: 'Find Parking',
          icon: 'pi pi-search',
          routerLink: 'user/find-parking'
        },
        {
          label: 'My Bookings',
          icon: 'pi pi-calendar',
          routerLink: 'user/bookings'
        },
        {
          label: 'Profile',
          icon: 'pi pi-user',
          routerLink: 'user/profile'
        }
      ];
    }
  }

  logout() {
    this.auth.logout();
  }

  getUserInitials(): string {
    if (!this.currentUser?.name) return 'U';
    return this.currentUser.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getUserRoleDisplay(): string {
    const role = this.currentUser?.role || 'user';
    
    switch (role) {
      case 'Admin':
        return 'Administrator';
      case 'ParkingOwner':
        return 'Parking Owner';
      case 'user':
        return 'User';
      default:
        return 'User';
    }
  }
  toggleSidebar() {
    this.sidebarVisible = !this.sidebarVisible;
  }
} 
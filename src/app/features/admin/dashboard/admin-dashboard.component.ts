import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TabViewModule } from 'primeng/tabview';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ChartModule } from 'primeng/chart';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TableModule,
    TabViewModule,
    BadgeModule,
    AvatarModule,
    TooltipModule,
    DialogModule,
    InputTextModule,
    DropdownModule,
    CalendarModule,
    ChartModule
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  totalUsers = 0;
  totalParkingOwners = 0;
  totalBookings = 0;
  totalRevenue = '0';

  maintenanceOptions = [
    { label: 'Enabled', value: 'enabled' },
    { label: 'Disabled', value: 'disabled' }
  ];

  currencyOptions = [
    { label: 'USD ($)', value: 'USD' },
    { label: 'EUR (€)', value: 'EUR' },
    { label: 'GBP (£)', value: 'GBP' }
  ];

  passwordPolicyOptions = [
    { label: 'Low', value: 'low' },
    { label: 'Medium', value: 'medium' },
    { label: 'High', value: 'high' }
  ];

  twoFactorOptions = [
    { label: 'Required', value: 'required' },
    { label: 'Optional', value: 'optional' },
    { label: 'Disabled', value: 'disabled' }
  ];

  chartOptions = {
    responsive: true,
    maintainAspectRatio: false
  };

  userRegistrationData: any = {
    labels: [],
    datasets: [{
      label: 'New Users',
      data: [],
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4
    }]
  };

  revenueData: any = {
    labels: [],
    datasets: [{
      label: 'Revenue',
      data: [],
      backgroundColor: '#10b981'
    }]
  };

  bookingData: any = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: []
    }]
  };

  utilizationData: any = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: []
    }]
  };

  constructor(private adminService: AdminService) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loadUserAndOwnerCounts();
    this.loadTotalBookings();
    this.loadTotalRevenue();
    this.loadUserRegistrationChart();
    this.loadRevenueChart();
    this.loadBookingStatusChart();
    this.loadParkingUtilizationChart();
  }

  loadTotalBookings() {
    this.adminService.getTotalBookings().subscribe(
      (response: any) => {
        this.totalBookings = response.data;
      },
      error => {
        console.error('Error loading total bookings:', error);
        this.totalBookings = 0;
      }
    );
  }

  loadTotalRevenue() {
    this.adminService.getTotalRevenue().subscribe(
      (response: any) => {
        debugger
        this.totalRevenue = response.data;
      },
      error => {
        console.error('Error loading total revenue:', error);
        this.totalRevenue = '0';
      }
    );
  }

  loadUserAndOwnerCounts() {
    this.adminService.getAllUsers().subscribe(
      (users: any) => {
        this.totalUsers = Array.isArray(users) ? users.length : (users?.data?.length ?? 0);
      },
      error => {
        this.totalUsers = 0;
      }
    );
    this.adminService.getAllParkingOwners().subscribe(
      (owners: any) => {
        this.totalParkingOwners = Array.isArray(owners) ? owners.length : (owners?.data?.length ?? 0);
      },
      error => {
        this.totalParkingOwners = 0;
      }
    );
  }

  loadUserRegistrationChart() {
    this.adminService.getUserRegistrationChart(6).subscribe(
      (response: any) => {
        this.userRegistrationData = response.data;
      },
      error => {
        console.error('Error loading user registration chart:', error);
        // Keep default empty chart structure
        this.userRegistrationData = {
          labels: [],
          datasets: [{
            label: 'New Users',
            data: [],
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4
          }]
        };
      }
    );
  }
  
  loadRevenueChart() {
    this.adminService.getRevenueChart(6).subscribe(
      (response: any) => {
        debugger
        this.revenueData = response.data;
      },
      error => {
        console.error('Error loading revenue chart:', error);
        // Keep default empty chart structure
        this.revenueData = {
          labels: [],
          datasets: [{
            label: 'Revenue',
            data: [],
            backgroundColor: '#10b981'
          }]
        };
      }
    );
  }

  loadBookingStatusChart() {
    this.adminService.getBookingStatusChart().subscribe(
      (response: any) => {
        this.bookingData = response.data;
      },
      error => {
        console.error('Error loading booking status chart:', error);
        this.bookingData = {
          labels: ['No Data'],
          datasets: [{
            data: [1],
            backgroundColor: ['#e5e7eb']
          }]
        };
      }
    );
  }

  loadParkingUtilizationChart() {
    this.adminService.getParkingUtilizationChart().subscribe(
      (response: any) => {
        this.utilizationData = response.data;
      },
      error => {
        console.error('Error loading parking utilization chart:', error);
        this.utilizationData = {
          labels: ['No Data'],
          datasets: [{
            data: [1],
            backgroundColor: ['#e5e7eb']
          }]
        };
      }
    );
  }

  getUserInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getRoleSeverity(role: string): "info" | "success" | "warn" | "danger" | "secondary" | "contrast" {
    switch (role) {
      case 'Admin': return 'danger';
      case 'parking-owner': return 'warn'; // <-- correct
      default: return 'info';
    }
  }

  getStatusSeverity(status: string): string {
    return status === 'active' ? 'success' : 'secondary';
  }
} 
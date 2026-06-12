import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ParkingOwnerService } from '../../../core/services/parking-owner.service';
import { Chart, registerables } from 'chart.js';

interface DashboardStats {
  totalSlots: number;
  availableSlots: number;
  occupiedSlots: number;
  totalRevenue: number;
  todayRevenue: number;
  monthlyRevenue: number;
  totalBookings: number;
  activeBookings: number;
}

interface Booking {
  id: string;
  customer: string;
  vehicle: string;
  slot: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: 'active' | 'completed' | 'cancelled';
}

interface ParkingSlot {
  id: string;
  status: 'available' | 'occupied' | 'maintenance';
  type: 'standard' | 'premium' | 'handicap' | 'ev' | 'motorcycle';
  currentBooking?: {
    customer: string;
    endTime: string;
    userId: number;
  };
  hourlyRate?: number;
  dailyRate?: number;
  description?: string;
  amenities?: string[];
}

interface SlotType {
  label: string;
  value: string;
}

interface RecentBooking {
  id: string;
  customer: string;
  vehicle: string;
  slot: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: string;
}
Chart.register(...registerables);
@Component({
  selector: 'app-parking-owner-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './parking-owner-dashboard.component.html',
  styleUrls: ['./parking-owner-dashboard.component.css']
})

export class ParkingOwnerDashboardComponent implements OnInit, AfterViewInit  {
  // Dashboard Statistics
  dashboardStats: DashboardStats = {
    totalSlots: 0,
    availableSlots: 0,
    occupiedSlots: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    monthlyRevenue: 0,
    totalBookings: 0,
    activeBookings: 0
  };

  @ViewChild('revenueChart') revenueChart!: ElementRef<HTMLCanvasElement>;
  @ViewChild('occupancyChart') occupancyChart!: ElementRef<HTMLCanvasElement>;
  private revenueChartInstance?: Chart;
  private occupancyChartInstance?: Chart;
  
  ngAfterViewInit(): void {
    setTimeout(() => {
      this.createCharts();
    }, 100);
  }

  private createCharts(): void {
    this.createRevenueChart();
    this.createOccupancyChart();
  }

   private createRevenueChart(): void {
    const ctx = this.revenueChart?.nativeElement?.getContext('2d');
    if (ctx) {
      this.revenueChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Total Revenue', 'Today Revenue', 'Monthly Revenue'],
          datasets: [{
            label: 'Revenue (₹)',
            data: [0, 0, 0], // Will be updated with real data
            backgroundColor: [
              'rgba(59, 130, 246, 0.8)',
              'rgba(16, 185, 129, 0.8)', 
              'rgba(245, 158, 11, 0.8)'
            ],
            borderColor: [
              '#3b82f6',
              '#10b981',
              '#f59e0b'
            ],
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function(value) {
                  return '₹' + Number(value).toLocaleString();
                }
              }
            }
          }
        }
      });
    }
  }

  private createOccupancyChart(): void {
    const ctx = this.occupancyChart?.nativeElement?.getContext('2d');
    if (ctx) {
      this.occupancyChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Available', 'Occupied', 'Maintenance'],
          datasets: [{
            data: [0, 0, 0], // Will be updated with real data
            backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      });
    }
  }

  private updateCharts(): void {
    this.updateRevenueChart();
    this.updateOccupancyChart();
  }
  private updateRevenueChart(): void {
    if (this.revenueChartInstance && this.dashboardStats) {
      this.revenueChartInstance.data.datasets[0].data = [
        this.dashboardStats.totalRevenue,
        this.dashboardStats.todayRevenue,
        this.dashboardStats.monthlyRevenue
      ];
      this.revenueChartInstance.update();
    }
  }

  private updateOccupancyChart(): void {
    if (this.occupancyChartInstance && this.dashboardStats) {
      const maintenanceSlots = this.getMaintenanceSlots();
      this.occupancyChartInstance.data.datasets[0].data = [
        this.dashboardStats.availableSlots,
        this.dashboardStats.occupiedSlots,
        maintenanceSlots
      ];
      this.occupancyChartInstance.update();
    }
  }

  // Recent Bookings
  recentBookings: Booking[] = [];

  // Parking Slots
  parkingSlots: ParkingSlot[] = [];
  
  // Active Tab
  activeTab = 'bookings';

  // Slot Types
  slotTypes: SlotType[] = [
    { label: 'Standard', value: 'standard' },
    { label: 'Premium', value: 'premium' },
    { label: 'Handicap', value: 'handicap' },
    { label: 'Electric Vehicle', value: 'ev' },
    { label: 'Motorcycle', value: 'motorcycle' }
  ];

  // Toast notification
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  constructor(private parkingOwnerService: ParkingOwnerService) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  // API Loading Methods
  loadDashboardData(): void {
    this.loadDashboardStats();
    this.loadRecentBookings();
    this.loadParkingSlots();
  }  

  loadDashboardStats(): void {
    this.parkingOwnerService.getDashboardStats().subscribe({
      next: (response) => {
        this.dashboardStats = response.data;
        this.updateCharts();
      },
      error: (error) => {
        console.error('Error loading dashboard stats:', error);
        this.showToastMessage('Failed to load dashboard statistics', 'error');
      }
    });
  }
  
  loadRecentBookings(): void {
    this.parkingOwnerService.getRecentBookings().subscribe({
      next: (response) => {
        this.recentBookings = response.data.map((booking: RecentBooking) => ({
          id: booking.id,
          customer: booking.customer,
          vehicle: booking.vehicle,
          slot: booking.slot,
          startTime: booking.startTime,
          endTime: booking.endTime,
          amount: booking.amount,
          status: booking.status as 'active' | 'completed' | 'cancelled'
        }));
      },
      error: (error) => {
        console.error('Error loading recent bookings:', error);
        this.showToastMessage('Failed to load recent bookings', 'error');
      }
    });
  }
  loadParkingSlots(): void {
    this.parkingOwnerService.getParkingSpaces().subscribe({
      next: (response) => {
        debugger
        this.parkingSlots = response.data.map(space => {
          debugger
          let finalStatus: 'available' | 'occupied' | 'maintenance';
          
          if (space.currentBooking && space.currentBooking !== null) {
            finalStatus = 'occupied';
          } else if (space.status === 'unavailable') {
            finalStatus = 'maintenance';
          } else {
            // Otherwise, it's available
            finalStatus = 'available';
          }
  
          return {
            id: space.name,
            status: finalStatus,
            type: this.mapSpaceType(space.type),
            currentBooking: space.currentBooking ? {
              customer: space.currentBooking.userName,
              endTime: space.currentBooking.endTime.toString(),
              userId: space.currentBooking.userId
            } : undefined,
            hourlyRate: space.hourlyRate,
            dailyRate: space.dailyRate,
            description: space.specificLocation,
            amenities: space.amenities
          };
        });
      },
      error: (error) => {
        console.error('Error loading parking slots:', error);
        this.showToastMessage('Failed to load parking slots', 'error');
      }
    });
  }
  
  // Helper method to map space types
  private mapSpaceType(apiType: string | undefined): 'standard' | 'premium' | 'handicap' | 'ev' | 'motorcycle' {
    if (!apiType) return 'standard';
    
    const type = apiType.toLowerCase();
    switch (type) {
      case 'premium':
        return 'premium';
      case 'handicap':
      case 'handicapped':
      case 'disabled':
        return 'handicap';
      case 'ev':
      case 'electric':
      case 'electric_vehicle':
        return 'ev';
      case 'motorcycle':
      case 'bike':
      case 'two_wheeler':
        return 'motorcycle';
      case 'standard':
      default:
        return 'standard';
    }
  }

  // Track by functions for ngFor optimization
  trackByBookingId(index: number, booking: Booking): string {
    return booking.id;
  }

  trackBySlotId(index: number, slot: ParkingSlot): string {
    return slot.id;
  }

  // Utility functions
  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getOccupancyPercentage(): number {
    if (this.dashboardStats.totalSlots === 0) return 0;
    return Math.round((this.dashboardStats.occupiedSlots / this.dashboardStats.totalSlots) * 100);
  }

  getMaintenanceSlots(): number {
    return this.parkingSlots.filter(slot => slot.status === 'maintenance').length;
  }

  getSlotTypeLabel(type: string): string {
    const slotType = this.slotTypes.find(st => st.value === type);
    return slotType ? slotType.label : type;
  }

  // Tab management
  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  // Slot management
  toggleSlotStatus(slot: ParkingSlot): void {
    if (slot.status === 'occupied') {
      return; // Cannot toggle occupied slots
    }

    const previousStatus = slot.status;
    
    if (slot.status === 'available') {
      slot.status = 'maintenance';
      this.dashboardStats.availableSlots--;
    } else if (slot.status === 'maintenance') {
      slot.status = 'available';
      this.dashboardStats.availableSlots++;
    }

    console.log(`Slot ${slot.id} status changed from ${previousStatus} to ${slot.status}`);
    this.showToastMessage(`Slot ${slot.id} is now ${slot.status}`, 'success');
  }

  editSlot(slot: ParkingSlot): void {
    console.log('Edit slot:', slot);
    this.showToastMessage(`Edit slot ${slot.id} - Feature coming soon!`, 'warning');
  }

  deleteSlot(slot: ParkingSlot): void {
    if (slot.status === 'occupied') {
      this.showToastMessage('Cannot delete an occupied parking slot', 'error');
      return;
    }

    const confirmDelete = confirm(`Are you sure you want to delete parking slot ${slot.id}?`);
    
    if (confirmDelete) {
      // Remove from slots array
      this.parkingSlots = this.parkingSlots.filter(s => s.id !== slot.id);
      
      // Update dashboard stats
      this.dashboardStats.totalSlots--;
      if (slot.status === 'available') {
        this.dashboardStats.availableSlots--;
      }

      this.showToastMessage(`Slot ${slot.id} deleted successfully`, 'success');
    }
  }

  // Booking management
  viewBooking(booking: Booking): void {
    console.log('View booking:', booking);
    this.showToastMessage(`Viewing booking ${booking.id} - Feature coming soon!`, 'warning');
  }

  editBooking(booking: Booking): void {
    console.log('Edit booking:', booking);
    this.showToastMessage(`Edit booking ${booking.id} - Feature coming soon!`, 'warning');
  }

  // Toast notifications
  showToastMessage(message: string, type: 'success' | 'error' | 'warning'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    // Auto hide after 3 seconds
    setTimeout(() => {
      this.hideToast();
    }, 3000);
  }

  hideToast(): void {
    this.showToast = false;
  }
}
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ParkingOwner } from '../../../core/services/auth.service';
import { ParkingOwnerService } from '../../../core/services/parking-owner.service';

interface Booking {
  id: number;
  user: { name: string; email: string; phone: string; };
  space: string;
  start: Date;
  end: Date;
  price: number;
  status: 'upcoming' | 'ongoing' | 'past';
  vehicle: string;
  paymentStatus: string;
}

interface Tab {
  label: string;
  value: 'upcoming' | 'ongoing' | 'past';
}

@Component({
  selector: 'app-parking-owner-bookings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './bookings.component.html',
  styleUrls: ['./bookings.component.css']
})
export class BookingsComponent {
  activeTab: 'upcoming' | 'ongoing' | 'past' = 'upcoming';
  expandedRows: { [key: number]: boolean } = {};

  tabs: Tab[] = [
    { label: 'Upcoming', value: 'upcoming' },
    { label: 'Ongoing', value: 'ongoing' },
    { label: 'Past', value: 'past' }
  ];

  bookings: Booking[] = []; 

  ngOnInit(): void {
    this.loadBookings();
  }
  constructor(private parkingOwnerService: ParkingOwnerService) {}

  loadBookings(): void {
    this.parkingOwnerService.getBookings().subscribe({
      next: (response) => {
        // Transform API data to match your existing interface
        this.bookings = response.data.map((booking : any) => ({
          id: booking.id,
          user: booking.user,
          space: booking.space,
          start: new Date(booking.start),
          end: new Date(booking.end),
          price: booking.price,
          status: this.mapStatus(booking.status),
          vehicle: booking.vehicle || 'N/A',
          paymentStatus: booking.paymentStatus || 'Pending'
        }));
      },
      error: (error) => {
        console.error('Error loading bookings:', error);
        // Keep empty array on error, or handle as needed
      }
    });
  }

  // Map API status to your existing status values
  private mapStatus(apiStatus: string): 'upcoming' | 'ongoing' | 'past' {
    debugger
    switch (apiStatus.toLowerCase()) {
      case 'upcoming':
      case 'pending':
        return 'upcoming';
      case 'ongoing':
      case 'active':
      case 'confirmed':
        return 'ongoing';
      case 'past':
      case 'completed':
      case 'cancelled':
        return 'past';
      default:
        return 'past'; // Default to past for unknown statuses
    }
  }

  // Keep all your existing methods unchanged
  setActiveTab(tab: 'upcoming' | 'ongoing' | 'past'): void {
    this.activeTab = tab;
  }

  toggleExpand(bookingId: number): void {
    this.expandedRows[bookingId] = !this.expandedRows[bookingId];
  }

  getBookingsByStatus(status: 'upcoming' | 'ongoing' | 'past'): Booking[] {
    return this.bookings.filter(booking => booking.status === status);
  }

  getCurrentBookings(): Booking[] {
    return this.getBookingsByStatus(this.activeTab);
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }

  calculateDuration(start: Date, end: Date): string {
    const diffMs = end.getTime() - start.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    }
    return `${diffMinutes}m`;
  }

  trackByBookingId(index: number, booking: Booking): number {
    return booking.id;
  }

  editBooking(booking: Booking): void {
    console.log('Edit booking:', booking);
    // Implement edit functionality
  }

  cancelBooking(booking: Booking): void {
    console.log('Cancel booking:', booking);
    // Implement cancel functionality
  }

  viewDetails(booking: Booking): void {
    console.log('View details:', booking);
    // Implement view details functionality
  }
}
// user-booking.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiResponse, BookingResponse, UserService } from '../../../core/services/user.service';

interface Booking {
  id: string;
  locationName: string;
  address: string;
  vehicleNumber: string;
  slotNumber?: string;
  startTime: Date;
  endTime: Date;
  duration: string; // Changed from number to string
  totalAmount: number;
  status: 'current' | 'upcoming' | 'completed' | 'cancelled';
  qrCode: string;
  paymentStatus: 'paid' | 'pending' | 'failed';
  rating?: number;
  review?: string;
  createdAt: Date;
  vehicleType: string; // Added this property
}

@Component({
  selector: 'app-user-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-booking.component.html',
  styleUrls: ['./user-booking.component.css']
})
export class UserBookingComponent implements OnInit {
  // UI State
  activeTab: 'current' | 'upcoming' | 'past' = 'current';
  historyFilter: string = 'all';
  openBookingMenu: string | null = null;
  showQRModal: boolean = false;
  selectedBookingForQR: Booking | null = null;
  
  // Toast
  showToast: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  // Data
  allBookings: Booking[] = [];

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadBookings();
    this.setupRealTimeUpdates();
  }

  private loadBookings(): void {
    this.userService.getUserBookings().subscribe((response: any) => {
      this.allBookings = response.data.map((b: any) => {
        debugger;
        // Parse datetime strings properly
        const startTimeStr = b.startTime.replace('Z', '');
        const endTimeStr = b.endTime.replace('Z', '');
        
        const startTime = new Date(startTimeStr);
        const endTime = new Date(endTimeStr);
        //debugger
        return {
          id: b.id.toString(),
          locationName: b.locationName,
          address: b.locationAddress,
          vehicleNumber: b.vehicleNumber,
          slotNumber: b.parkingSpaceName,
          startTime: startTime,
          endTime: endTime,
          duration: b.duration,
          totalAmount: b.totalAmount,
          status: this.determineBookingStatus(startTime, endTime, b.bookingStatus),
          qrCode: `QR-${b.id}`,
          paymentStatus: b.paymentStatus ? b.paymentStatus.toLowerCase() : 'pending',
          createdAt: new Date(b.createdAt),
          vehicleType: b.vehicleType
        };
      });
      
      // Add console log to debug
      console.log('Processed bookings:', this.allBookings);
      console.log('Current bookings:', this.getCurrentBookings());
    });
  }

  private determineBookingStatus(startTime: Date, endTime: Date, bookingStatus: string): 'current' | 'upcoming' | 'completed' | 'cancelled' {
    const now = new Date();
    
    if (bookingStatus.toLowerCase() === 'cancelled') {
      return 'cancelled';
    }
    
    if (now >= startTime && now <= endTime) {
      return 'current';
    } else if (now < startTime) {
      return 'upcoming';
    } else {
      return 'completed';
    }
  }
  

  // Booking Data Getters
  getCurrentBookings(): Booking[] {
    return this.allBookings.filter(booking => booking.status === 'current');
  }

  getUpcomingBookings(): Booking[] {
    return this.allBookings.filter(booking => booking.status === 'upcoming')
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  getPastBookings(): Booking[] {
    return this.allBookings.filter(booking => 
      booking.status === 'completed' || booking.status === 'cancelled')
      .sort((a, b) => b.endTime.getTime() - a.endTime.getTime());
  }

  getFilteredPastBookings(): Booking[] {
    let filtered = this.getPastBookings();
    const now = new Date();

    switch (this.historyFilter) {
      case 'completed':
        filtered = filtered.filter(b => b.status === 'completed');
        break;
      case 'cancelled':
        filtered = filtered.filter(b => b.status === 'cancelled');
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(b => b.endTime >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(b => b.endTime >= monthAgo);
        break;
    }

    return filtered;
  }

  // Statistics
  getCurrentStatusText(): string {
    const current = this.getCurrentBookings();
    if (current.length === 0) return 'No active sessions';
    if (current.length === 1) return 'Active session';
    return 'Multiple sessions';
  }

  getUpcomingStatusText(): string {
    const upcoming = this.getUpcomingBookings();
    if (upcoming.length === 0) return 'No scheduled bookings';
    const next = upcoming[0];
    if (next) {
      const timeUntil = this.getTimeUntilStart(next);
      return `Next: ${timeUntil}`;
    }
    return 'Scheduled';
  }
  getTotalSpent(): number {
    return this.allBookings
      .filter(b => b.status !== 'cancelled')
      .reduce((total, booking) => total + booking.totalAmount, 0);
  }
  
  getMonthlySpent(): number {
    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    return this.allBookings
      .filter(b => b.status !== 'cancelled' && b.createdAt >= monthAgo)
      .reduce((total, booking) => total + booking.totalAmount, 0);
  }

  
  getCompletionRate(): number {
    const totalBookings = this.getPastBookings().length;
    if (totalBookings === 0) return 100;
    
    const completedBookings = this.getPastBookings()
      .filter(b => b.status === 'completed').length;
    
    return Math.round((completedBookings / totalBookings) * 100);
  }

  // Time Calculations
  getTimeRemaining(booking: Booking): string {
    const now = new Date();
    const remaining = booking.endTime.getTime() - now.getTime();
    
    if (remaining <= 0) return 'Expired';
    
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  getTimeUntilStart(booking: Booking): string {
    const now = new Date();
    const timeUntil = booking.startTime.getTime() - now.getTime();
    
    if (timeUntil <= 0) return 'Starting soon';
    
    const days = Math.floor(timeUntil / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeUntil % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeUntil % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) {
      return `${days}d ${hours}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  getBookingProgress(booking: Booking): number {
    const now = new Date();
    const total = booking.endTime.getTime() - booking.startTime.getTime();
    const elapsed = now.getTime() - booking.startTime.getTime();
    
    return Math.max(0, Math.min(100, (elapsed / total) * 100));
  }

  // UI Methods
  setActiveTab(tab: 'current' | 'upcoming' | 'past'): void {
    this.activeTab = tab;
    this.closeAllMenus();
  }

  toggleBookingMenu(bookingId: string): void {
    this.openBookingMenu = this.openBookingMenu === bookingId ? null : bookingId;
  }

  closeAllMenus(): void {
    this.openBookingMenu = null;
  }

  applyHistoryFilter(): void {
    // Filter is applied automatically through getFilteredPastBookings()
  }

  trackByBookingId(index: number, booking: Booking): string {
    return booking.id;
  }

  // Action Methods
  quickBookParking(): void {
    this.showToastMessage('Redirecting to booking page...', 'success');
    // Navigate to booking page
  }

  showQRCode(booking: Booking): void {
    this.selectedBookingForQR = booking;
    this.showQRModal = true;
  }

  closeQRModal(): void {
    this.showQRModal = false;
    this.selectedBookingForQR = null;
  }

  shareQRCode(): void {
    if (this.selectedBookingForQR) {
      this.showToastMessage('QR code shared successfully', 'success');
      // Implement sharing logic
    }
  }

  extendBooking(booking: Booking): void {
    this.showToastMessage('Extend booking feature coming soon', 'warning');
    this.closeAllMenus();
  }

  modifyBooking(booking: Booking): void {
    this.showToastMessage('Modify booking feature coming soon', 'warning');
    this.closeAllMenus();
  }

  cancelBooking(booking: Booking): void {
    if (confirm(`Are you sure you want to cancel booking #${booking.id}?`)) {
      this.userService.cancelBooking(Number(booking.id.replace('PK', ''))).subscribe({
        next: () => {
          booking.status = 'cancelled';
          this.showToastMessage('Booking cancelled successfully', 'success');
        },
        error: () => {
          this.showToastMessage('Failed to cancel booking', 'error');
        }
      });
    }
    this.closeAllMenus();
  }
  getDirections(booking: Booking): void {
    this.showToastMessage('Opening directions...', 'success');
    // Open maps with directions
    this.closeAllMenus();
  }

  downloadReceipt(booking: Booking): void {
    const receipt = this.generateReceipt(booking);
    const blob = new Blob([receipt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parking-receipt-${booking.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    
    this.showToastMessage('Receipt downloaded successfully', 'success');
    this.closeAllMenus();
  }

  bookAgain(booking: Booking): void {
    this.showToastMessage('Booking same location...', 'success');
    // Pre-fill booking form with same location
    this.closeAllMenus();
  }

  rateExperience(booking: Booking): void {
    this.showToastMessage('Rate experience feature coming soon', 'warning');
    this.closeAllMenus();
  }

  // Utility Methods
  private generateReceipt(booking: Booking): string {
    return `
PARKING BOOKING RECEIPT
======================

Booking ID: ${booking.id}
Location: ${booking.locationName}
Address: ${booking.address}
Vehicle: ${booking.vehicleNumber}
Slot: ${booking.slotNumber || 'Auto-assigned'}
Date: ${booking.startTime.toLocaleDateString()}
Time: ${booking.startTime.toLocaleTimeString()} - ${booking.endTime.toLocaleTimeString()}
Duration: ${booking.duration} hours
Amount: ₹${booking.totalAmount}
Status: ${booking.status}
Payment: ${booking.paymentStatus}

Thank you for using our service!
    `;
  }

  private setupRealTimeUpdates(): void {
    // Update booking statuses every minute
    setInterval(() => {
      const now = new Date();
      this.allBookings.forEach(booking => {
        if (booking.status === 'upcoming' && booking.startTime <= now) {
          booking.status = 'current';
        } else if (booking.status === 'current' && booking.endTime <= now) {
          booking.status = 'completed';
        }
      });
    }, 60000); // Check every minute
  }

  // Toast Methods
  showToastMessage(message: string, type: 'success' | 'error' | 'warning'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.hideToast();
    }, 3000);
  }

  hideToast(): void {
    this.showToast = false;
  }
}
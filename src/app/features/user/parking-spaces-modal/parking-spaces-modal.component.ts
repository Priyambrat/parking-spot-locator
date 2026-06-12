import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, ParkingLocationsResponseDto, BookingRequest } from '../../../core/services/user.service';

// Updated interface to match your API response
export interface ParkingSpaceResponseDto {
  id: number;
  name: string;
  locationId: number;
  locationName: string;
  locationAddress: string;
  specificLocation: string;
  type: string;
  status: string; // 'available', 'occupied', 'reserved'
  hourlyRate: number;
  dailyRate: number;
  amenities: string[];
  imageUrls: string[];
  currentBooking: any;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-parking-spaces-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './parking-spaces-modal.component.html',
  styleUrls: ['./parking-spaces-modal.component.css']
})
export class ParkingSpacesModalComponent implements OnInit, OnChanges {
  @Input() location: ParkingLocationsResponseDto | null = null;
  @Input() isVisible: boolean = false;
  @Output() closeModalEvent = new EventEmitter<void>();
  @Output() bookingSuccess = new EventEmitter<any>();

  parkingSpaces: ParkingSpaceResponseDto[] = [];
  selectedSpace: ParkingSpaceResponseDto | null = null;
  isLoadingSpaces = false;
  isBooking = false;
  errorMessage = '';

  bookingData: BookingRequest = {
    locationId: 0,  // Add this
    parkingSpaceId: 0,
    startTime: '',
    endTime: '',
    specialRequests: '',  // Add this
    vehicleType: '',
    vehicleNumber: '',  // Rename from vehiclePlateNumber
    paymentMethod: 'Card'  // Add this with default
  };

  minDateTime = '';

  constructor(private userService: UserService) {
    this.setMinDateTime();
  }

  ngOnInit() {
    if (this.isVisible && this.location) {
      this.loadParkingSpaces();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isVisible'] && this.isVisible && this.location) {
      this.loadParkingSpaces();
    }
    if (changes['location'] && this.location) {
      this.resetModal();
    }
  }

  private setMinDateTime() {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30); // Minimum 30 minutes from now
    this.minDateTime = now.toISOString().slice(0, 16);
  }

  loadParkingSpaces() {
    debugger
    if (!this.location) return;

    this.isLoadingSpaces = true;
    this.errorMessage = '';

    this.userService.getParkingSpacesByLocationId(this.location.id).subscribe({
      next: (response) => {
        // Handle both wrapped and direct responses
        const rawSpaces = response?.data || response || [];
        this.parkingSpaces = this.mapApiResponseToSpaces(rawSpaces);
        this.isLoadingSpaces = false;
      },
      error: (error) => {
        console.error('Error loading parking spaces:', error);
        this.errorMessage = 'Failed to load parking spaces. Please try again.';
        this.isLoadingSpaces = false;
      }
    });
  }

  // Map API response to match the component's expected structure
  private mapApiResponseToSpaces(apiSpaces: any[]): ParkingSpaceResponseDto[] {
    debugger
    return apiSpaces.map(space => ({
      id: space.id,
      name: space.name, // "MC-H001"
      locationId: space.locationId,
      locationName: space.locationName,
      locationAddress: space.locationAddress,
      specificLocation: space.specificLocation,
      type: space.type, // "handicap", "standard", etc.
      status: space.status, // "available", "occupied", "reserved"
      hourlyRate: space.hourlyRate,
      dailyRate: space.dailyRate,
      amenities: space.amenities || [],
      imageUrls: space.imageUrls || [],
      currentBooking: space.currentBooking,
      createdAt: space.createdAt,
      updatedAt: space.updatedAt
    }));
  }

  selectSpace(space: ParkingSpaceResponseDto) {
    // Check status instead of isOccupied/isReserved
    if (space.status === 'occupied' || space.status === 'reserved') return;
    
    this.selectedSpace = space;
    this.bookingData.parkingSpaceId = space.id;
    this.bookingData.locationId = this.location?.id || 0; 
    
    // Set default start time to current time + 30 minutes
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    this.bookingData.startTime = now.toISOString().slice(0, 16);
    
    // Set default end time to 2 hours later
    const endTime = new Date(now);
    endTime.setHours(endTime.getHours() + 2);
    this.bookingData.endTime = endTime.toISOString().slice(0, 16);
  }

  cancelSelection() {
    this.selectedSpace = null;
    this.bookingData = {
      locationId: 0,  // Add this
      parkingSpaceId: 0,
      startTime: '',
      endTime: '',
      specialRequests: '',  // Add this
      vehicleType: '',
      vehicleNumber: '',  // Rename from vehiclePlateNumber
      paymentMethod: 'Card'  // Add this
    };
  }
  

  calculateDuration(): string {
    if (!this.bookingData.startTime || !this.bookingData.endTime) return '';
    
    const start = new Date(this.bookingData.startTime);
    const end = new Date(this.bookingData.endTime);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} minutes`;
    } else if (diffHours === 1) {
      return '1 hour';
    } else {
      const hours = Math.floor(diffHours);
      const minutes = Math.floor((diffHours - hours) * 60);
      return minutes > 0 ? `${hours} hours ${minutes} minutes` : `${hours} hours`;
    }
  }

  calculateTotalAmount(): number {
    if (!this.selectedSpace || !this.bookingData.startTime || !this.bookingData.endTime) return 0;
    
    const start = new Date(this.bookingData.startTime);
    const end = new Date(this.bookingData.endTime);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    // If booking is for more than 8 hours, use daily rate
    if (diffHours >= 8) {
      const days = Math.ceil(diffHours / 24);
      return days * this.selectedSpace.dailyRate;
    } else {
      return Math.ceil(diffHours) * this.selectedSpace.hourlyRate;
    }
  }

  isBookingFormValid(): boolean {
    return !!(
      this.selectedSpace &&
      this.bookingData.startTime &&
      this.bookingData.endTime &&
      new Date(this.bookingData.endTime) > new Date(this.bookingData.startTime)
    );
  }

  submitBooking() {
    if (!this.isBookingFormValid()) return;
  debugger
    this.isBooking = true;
  
    // Create booking request - updated to match backend DTO
    const bookingRequest: BookingRequest = {
      locationId: this.bookingData.locationId,  // Add this - required by backend
      parkingSpaceId: this.bookingData.parkingSpaceId,
      startTime: new Date(this.bookingData.startTime).toISOString(),
      endTime: new Date(this.bookingData.endTime).toISOString(),
      specialRequests: this.bookingData.specialRequests || '',  // Add this
      vehicleType: this.bookingData.vehicleType,
      vehicleNumber: this.bookingData.vehicleNumber,  // Changed from vehiclePlateNumber
      paymentMethod: this.bookingData.paymentMethod || 'Card'  // Add this
    };
  
    this.userService.createBooking(bookingRequest).subscribe({
      next: (response) => {
        this.isBooking = false;
        // Handle both wrapped and direct responses
        this.bookingSuccess.emit(response?.data || response);
        this.closeModal();
      },
      error: (error) => {
        console.error('Booking error:', error);
        this.isBooking = false;
        // Handle error - show toast or error message
        this.errorMessage = error.error?.message || 'Failed to create booking. Please try again.';
      }
    });
  }

  closeModal() {
    this.closeModalEvent.emit();
    this.resetModal();
  }

  private resetModal() {
    this.selectedSpace = null;
    this.parkingSpaces = [];
    this.errorMessage = '';
    this.isLoadingSpaces = false;
    this.isBooking = false;
    this.bookingData = {
      locationId: 0,  // Add this
      parkingSpaceId: 0,
      startTime: '',
      endTime: '',
      specialRequests: '',  // Add this
      vehicleType: '',
      vehicleNumber: '',  // Rename from vehiclePlateNumber
      paymentMethod: 'Card'  // Add this
    };
  }

  // Helper methods for template - updated to match your API
  getSpaceTypeDisplayName(type: string): string {
    const typeMap: { [key: string]: string } = {
      'standard': 'Standard',
      'compact': 'Compact',
      'large': 'Large',
      'handicap': 'Accessible',
      'ev': 'EV Charging',
      'premium': 'Premium',
      'motorcycle': 'Motorcycle'
    };
    return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
  }

  getFeatureDisplayName(feature: string): string {
    // Your API returns features like ["Wheelchair Access", "CCTV", "Close to Entrance", "24/7 Access"]
    // which are already human-readable, so just return them as-is
    return feature;
  }

  // Helper method to get space size based on type
  getSpaceSize(type: string): string {
    const sizeMap: { [key: string]: string } = {
      'compact': 'Compact',
      'standard': 'Standard',
      'large': 'Large',
      'handicap': 'Accessible',
      'ev': 'Standard',
      'premium': 'Large',
      'motorcycle': 'Small'
    };
    return sizeMap[type] || 'Standard';
  }

  // Check if space is available
  isSpaceAvailable(space: ParkingSpaceResponseDto): boolean {
    return space.status === 'available';
  }

  // Check if space is occupied
  isSpaceOccupied(space: ParkingSpaceResponseDto): boolean {
    return space.status === 'occupied';
  }

  // Check if space is reserved
  isSpaceReserved(space: ParkingSpaceResponseDto): boolean {
    return space.status === 'reserved';
  }
}
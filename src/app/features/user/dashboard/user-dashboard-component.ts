import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../../../core/services/user.service'; // Adjust path as needed

// Interfaces
interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface Booking {
  id: string;
  locationName: string;
  address: string;
  vehicleNumber: string;
  endTime: Date;
  qrCode: string;
}

interface FavoriteLocation {
  id: number;
  locationId: number;
  locationName: string;
  address: string;
  timesBooked: number;
  totalSpent: number;
  latitude: number;
  longitude: number;
  addedAt: Date;
  amenities?: string[];
  distance?: number; // Calculate this locally
}

interface Vehicle {
  id: string;
  number: string;
  type: 'car' | 'motorcycle' | 'suv';
  make: string;
  model: string;
  color: string;
  isDefault: boolean;
  totalBookings: number;
  totalHours: number;
  totalSpent: number;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit, OnDestroy {
  // User data
  currentUser: User = {
    id: '1',
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+91 9876543210'
  };

  // UI state
  activeTab = 'favorites';
  showUserMenu = false;
  openVehicleMenu: string | null = null;

  // Modal states
  showAddVehicleModal = false;
  showQRModal = false;
  editingVehicle: Vehicle | null = null;
  selectedBookingForQR: Booking | null = null;

  // Loading states
  isLoadingFavorites = false;
  isRemovingFavorite = false;

  // Forms
  vehicleForm!: FormGroup;

  // Toast
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  // Data
  favoriteLocations: FavoriteLocation[] = [];

  vehicles: Vehicle[] = [
    {
      id: '1',
      number: 'MH12AB1234',
      type: 'car',
      make: 'Honda',
      model: 'City',
      color: 'White',
      isDefault: true,
      totalBookings: 25,
      totalHours: 68,
      totalSpent: 3400
    },
    {
      id: '2',
      number: 'MH14CD5678',
      type: 'suv',
      make: 'Hyundai',
      model: 'Creta',
      color: 'Blue',
      isDefault: false,
      totalBookings: 12,
      totalHours: 30,
      totalSpent: 1500
    }
  ];

  // Computed properties - these are used in the HTML template
  get totalHours(): number {
    return this.vehicles.reduce((sum, vehicle) => sum + vehicle.totalHours, 0);
  }

  get averageHours(): number {
    const totalBookings = this.vehicles.reduce((sum, vehicle) => sum + vehicle.totalBookings, 0);
    return totalBookings > 0 ? this.totalHours / totalBookings : 0;
  }

  // Amenity and vehicle type labels
  amenityLabels: { [key: string]: string } = {
    covered: 'Covered',
    security: 'Security',
    ev_charging: 'EV Charging',
    premium: 'Premium',
    wheelchair: 'Wheelchair Access',
    lighting: 'Well Lit'
  };

  vehicleTypeLabels: { [key: string]: string } = {
    car: 'Car',
    motorcycle: 'Motorcycle',
    suv: 'SUV'
  };

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private userService: UserService
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    this.loadFavoriteLocations();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  private initializeForms() {
    this.vehicleForm = this.fb.group({
      number: ['', [Validators.required, Validators.pattern(/^[A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{4}$/)]],
      type: ['car', Validators.required],
      make: ['', Validators.required],
      model: ['', Validators.required],
      color: ['White', Validators.required],
      isDefault: [false]
    });
  }

  // Load favorite locations from API
  private loadFavoriteLocations() {
    this.isLoadingFavorites = true;
    
    this.userService.getUserFavoriteLocations().subscribe({
      next: (response) => {
        this.favoriteLocations = response.data.map(location => ({
          ...location,
          distance: this.calculateDistance(location.latitude, location.longitude), // Calculate distance
          addedAt: new Date(location.addedAt)
        }));
        this.isLoadingFavorites = false;
      },
      error: (error) => {
        console.error('Error loading favorite locations:', error);
        this.showToastMessage('Failed to load favorite locations', 'error');
        this.isLoadingFavorites = false;
      }
    });
  }

  // Calculate distance from user's location (mock implementation)
  private calculateDistance(lat: number, lng: number): number {
    // Mock user location (Vadodara, Gujarat)
    const userLat = 22.3072;
    const userLng = 73.1812;
    
    // Simple distance calculation (Haversine formula approximation)
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat - userLat) * Math.PI / 180;
    const dLng = (lng - userLng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(userLat * Math.PI / 180) * Math.cos(lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    return Math.round(distance * 10) / 10; // Round to 1 decimal place
  }

  // Utility methods
  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  trackByLocationId(index: number, location: FavoriteLocation): string {
    return location.id.toString();
  }

  trackByVehicleId(index: number, vehicle: Vehicle): string {
    return vehicle.id;
  }

  getAmenityLabel(amenity: string): string {
    return this.amenityLabels[amenity] || amenity;
  }

  getVehicleTypeLabel(type: string): string {
    return this.vehicleTypeLabels[type] || type;
  }

  getMostUsedLocation(): string {
    if (this.favoriteLocations.length === 0) return 'No saved locations';
    
    const mostUsed = this.favoriteLocations.reduce((prev, current) => 
      prev.timesBooked > current.timesBooked ? prev : current
    );
    
    return `Most used: ${mostUsed.locationName}`;
  }

  // Navigation methods
  setActiveTab(tab: string) {
    this.activeTab = tab;
    this.closeAllMenus();
  }

  toggleUserMenu() {
    this.showUserMenu = !this.showUserMenu;
  }

  toggleVehicleMenu(vehicleId: string) {
    this.openVehicleMenu = this.openVehicleMenu === vehicleId ? null : vehicleId;
  }

  closeAllMenus() {
    this.showUserMenu = false;
    this.openVehicleMenu = null;
  }

  // Favorite locations actions - now dynamic
  removeFavorite(locationId: number) {
    const location = this.favoriteLocations.find(loc => loc.id === locationId);
    if (!location) return;
    
    const confirmRemove = confirm(`Remove ${location.locationName} from your saved locations?`);
    
    if (confirmRemove) {
      this.isRemovingFavorite = true;
      
      this.userService.removeFromFavorites(location.locationId).subscribe({
        next: (response) => {
          // Remove from local array
          this.favoriteLocations = this.favoriteLocations.filter(loc => loc.id !== locationId);
          this.showToastMessage(`${location.locationName} removed from saved locations`, 'success');
          this.isRemovingFavorite = false;
        },
        error: (error) => {
          console.error('Error removing favorite:', error);
          this.showToastMessage('Failed to remove from favorites', 'error');
          this.isRemovingFavorite = false;
        }
      });
    }
  }

  // Add to favorites method (can be called from other components)
  addToFavorites(locationId: number) {
    this.userService.addToFavorites(locationId).subscribe({
      next: (response) => {
        this.showToastMessage('Location added to favorites', 'success');
        // Reload favorites to get updated list
        this.loadFavoriteLocations();
      },
      error: (error) => {
        console.error('Error adding to favorites:', error);
        const errorMessage = error.error?.message || 'Failed to add to favorites';
        this.showToastMessage(errorMessage, 'error');
      }
    });
  }

  // Check if location is in favorites
  isLocationFavorite(locationId: number): boolean {
    return this.favoriteLocations.some(fav => fav.locationId === locationId);
  }

  viewOnMap(location: FavoriteLocation) {
    this.showToastMessage(`Viewing ${location.locationName} on map`, 'success');
    this.router.navigate(['/map'], { 
      state: { 
        location: {
          ...location,
          lat: location.latitude,
          lng: location.longitude,
          name: location.locationName
        } 
      } 
    });
  }

  quickBookLocation(location: FavoriteLocation) {
    this.showToastMessage(`Quick booking at ${location.locationName}`, 'success');
    this.router.navigate(['/booking'], { 
      state: { 
        location: {
          ...location,
          lat: location.latitude,
          lng: location.longitude,
          name: location.locationName
        } 
      } 
    });
  }

  exploreLocations() {
    this.router.navigate(['/map']);
  }

  // Refresh favorites
  refreshFavorites() {
    this.loadFavoriteLocations();
  }

  // Vehicle management (unchanged)
  addVehicle() {
    this.editingVehicle = null;
    this.vehicleForm.reset({
      type: 'car',
      color: 'White',
      isDefault: this.vehicles.length === 0
    });
    this.showAddVehicleModal = true;
  }

  editVehicle(vehicle: Vehicle) {
    this.editingVehicle = vehicle;
    this.vehicleForm.patchValue({
      number: vehicle.number,
      type: vehicle.type,
      make: vehicle.make,
      model: vehicle.model,
      color: vehicle.color,
      isDefault: vehicle.isDefault
    });
    this.showAddVehicleModal = true;
    this.closeAllMenus();
  }

  setDefaultVehicle(vehicle: Vehicle) {
    this.vehicles.forEach(v => v.isDefault = false);
    vehicle.isDefault = true;
    
    this.showToastMessage(`${vehicle.number} set as default vehicle`, 'success');
    this.closeAllMenus();
  }

  deleteVehicle(vehicle: Vehicle) {
    if (this.vehicles.length <= 1) {
      this.showToastMessage('You must have at least one vehicle', 'error');
      return;
    }
    
    const confirmDelete = confirm(`Delete vehicle ${vehicle.number}?`);
    
    if (confirmDelete) {
      this.vehicles = this.vehicles.filter(v => v.id !== vehicle.id);
      
      if (vehicle.isDefault && this.vehicles.length > 0) {
        this.vehicles[0].isDefault = true;
      }
      
      this.showToastMessage(`Vehicle ${vehicle.number} deleted`, 'success');
    }
    
    this.closeAllMenus();
  }

  closeAddVehicleModal() {
    this.showAddVehicleModal = false;
    this.editingVehicle = null;
    this.vehicleForm.reset();
  }

  saveVehicle() {
    if (!this.vehicleForm.valid) {
      this.markFormGroupTouched();
      return;
    }
    
    const formValue = this.vehicleForm.value;
    
    if (this.editingVehicle) {
      const index = this.vehicles.findIndex(v => v.id === this.editingVehicle!.id);
      if (index !== -1) {
        this.vehicles[index] = {
          ...this.editingVehicle,
          ...formValue
        };
        
        this.showToastMessage(`Vehicle ${formValue.number} updated successfully`, 'success');
      }
    } else {
      const newVehicle: Vehicle = {
        id: Date.now().toString(),
        number: formValue.number,
        type: formValue.type,
        make: formValue.make,
        model: formValue.model,
        color: formValue.color,
        isDefault: formValue.isDefault,
        totalBookings: 0,
        totalHours: 0,
        totalSpent: 0
      };
      
      if (newVehicle.isDefault) {
        this.vehicles.forEach(v => v.isDefault = false);
      }
      
      this.vehicles.push(newVehicle);
      this.showToastMessage(`Vehicle ${formValue.number} added successfully`, 'success');
    }
    
    this.closeAddVehicleModal();
  }

  private markFormGroupTouched() {
    Object.keys(this.vehicleForm.controls).forEach(key => {
      this.vehicleForm.get(key)?.markAsTouched();
    });
  }

  viewVehicleHistory(vehicle: Vehicle) {
    this.showToastMessage(`Found bookings for ${vehicle.number}`, 'success');
    this.closeAllMenus();
  }

  quickBookWithVehicle(vehicle: Vehicle) {
    this.showToastMessage(`Quick booking with ${vehicle.number}`, 'success');
    this.router.navigate(['/booking'], { state: { vehicle } });
  }

  // QR Code modal methods
  closeQRModal() {
    this.showQRModal = false;
    this.selectedBookingForQR = null;
  }

  shareQRCode() {
    if (this.selectedBookingForQR) {
      if (navigator.share) {
        navigator.share({
          title: 'Parking QR Code',
          text: `QR Code for parking at ${this.selectedBookingForQR.locationName}`,
          url: window.location.href
        });
      } else {
        this.showToastMessage('QR code sharing - Feature coming soon!', 'warning');
      }
    }
  }

  // User menu actions
  goToProfile() {
    this.showToastMessage('Profile settings - Feature coming soon!', 'warning');
    this.showUserMenu = false;
  }

  goToPaymentMethods() {
    this.showToastMessage('Payment methods - Feature coming soon!', 'warning');
    this.showUserMenu = false;
  }

  logout() {
    const confirmLogout = confirm('Are you sure you want to logout?');
    
    if (confirmLogout) {
      this.showToastMessage('Logged out successfully', 'success');
      this.router.navigate(['/login']);
    }
    
    this.showUserMenu = false;
  }

  // Toast methods
  showToastMessage(message: string, type: 'success' | 'error' | 'warning') {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.hideToast();
    }, 3000);
  }

  // Form validation helpers
  isFieldInvalid(fieldName: string): boolean {
    const field = this.vehicleForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.vehicleForm.get(fieldName);
    if (field && field.errors && field.touched) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['pattern'] && fieldName === 'number') {
        return 'Invalid vehicle number format (e.g., MH12AB1234)';
      }
    }
    return '';
  }

  hideToast() {
    this.showToast = false;
  }
}
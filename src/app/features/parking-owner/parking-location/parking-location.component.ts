// parking-location/parking-location.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ParkingLocation, CreateParkingLocationDto, UpdateParkingLocationDto } from '../../../core/services/parking-owner.service';
import { ParkingOwnerService } from '../../../core/services/parking-owner.service';

@Component({
  selector: 'app-parking-location',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './parking-location.component.html',
  styleUrls: ['./parking-location.component.css']
})
export class ParkingLocationComponent implements OnInit {
  locations: ParkingLocation[] = [];
  locationForm: FormGroup;
  editingLocation: ParkingLocation | null = null;
  isLoading = false;
  showForm = false;
  
  // Days of the week for operating days
  daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  constructor(
    private parkingService: ParkingOwnerService,
    private fb: FormBuilder
  ) {
    this.locationForm = this.createLocationForm();
  }

  ngOnInit(): void {
    this.loadLocations();
  }

  private createLocationForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      address: ['', [Validators.required, Validators.maxLength(500)]],
      city: ['', Validators.maxLength(50)],
      state: ['', Validators.maxLength(50)],
      zipCode: ['', Validators.maxLength(10)],
      country: ['', Validators.maxLength(50)],
      latitude: ['', [Validators.min(-90), Validators.max(90)]],
      longitude: ['', [Validators.min(-180), Validators.max(180)]],
      description: ['', Validators.maxLength(1000)],
      openingTime: [''],
      closingTime: [''],
      operatingDays: [this.daysOfWeek] // Default to all days
    });
  }

  loadLocations(): void {
    this.isLoading = true;
    this.parkingService.getParkingLocations().subscribe({
      next: (response) => {
        this.locations = response.data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading locations:', error);
        this.isLoading = false;
      }
    });
  }

  showCreateForm(): void {
    this.editingLocation = null;
    this.locationForm.reset();
    this.locationForm.patchValue({
      operatingDays: this.daysOfWeek
    });
    this.showForm = true;
  }

  editLocation(location: ParkingLocation): void {
    this.editingLocation = location;
    this.locationForm.patchValue({
      name: location.name,
      address: location.address,
      city: location.city,
      state: location.state,
      zipCode: location.zipCode,
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      description: location.description,
      openingTime: location.openingTime,
      closingTime: location.closingTime,
      operatingDays: location.operatingDays
    });
    this.showForm = true;
  }

  onSubmit(): void {
    if (this.locationForm.valid) {
      const formValue = this.locationForm.value;
      
      if (this.editingLocation) {
        this.updateLocation(formValue);
      } else {
        this.createLocation(formValue);
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private createLocation(formValue: any): void {
    this.isLoading = true;
    const createDto: CreateParkingLocationDto = {
      name: formValue.name,
      address: formValue.address,
      city: formValue.city,
      state: formValue.state,
      zipCode: formValue.zipCode,
      country: formValue.country,
      latitude: formValue.latitude ? parseFloat(formValue.latitude) : undefined,
      longitude: formValue.longitude ? parseFloat(formValue.longitude) : undefined,
      description: formValue.description,
      openingTime: formValue.openingTime,
      closingTime: formValue.closingTime,
      operatingDays: formValue.operatingDays
    };

    this.parkingService.createParkingLocation(createDto).subscribe({
      next: (response) => {
        console.log('Location created successfully:', response.message);
        this.loadLocations();
        this.cancelForm();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error creating location:', error);
        this.isLoading = false;
      }
    });
  }

  private updateLocation(formValue: any): void {
    if (!this.editingLocation) return;

    this.isLoading = true;
    const updateDto: UpdateParkingLocationDto = {
      name: formValue.name,
      address: formValue.address,
      city: formValue.city,
      state: formValue.state,
      zipCode: formValue.zipCode,
      country: formValue.country,
      latitude: formValue.latitude ? parseFloat(formValue.latitude) : undefined,
      longitude: formValue.longitude ? parseFloat(formValue.longitude) : undefined,
      description: formValue.description,
      openingTime: formValue.openingTime,
      closingTime: formValue.closingTime,
      operatingDays: formValue.operatingDays
    };

    this.parkingService.updateParkingLocation(this.editingLocation.id, updateDto).subscribe({
      next: (response) => {
        console.log('Location updated successfully:', response.message);
        this.loadLocations();
        this.cancelForm();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error updating location:', error);
        this.isLoading = false;
      }
    });
  }

  deleteLocation(location: ParkingLocation): void {
    if (confirm(`Are you sure you want to delete "${location.name}"? This action cannot be undone.`)) {
      this.isLoading = true;
      this.parkingService.deleteParkingLocation(location.id).subscribe({
        next: (response) => {
          console.log('Location deleted successfully:', response.message);
          this.loadLocations();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error deleting location:', error);
          this.isLoading = false;
        }
      });
    }
  }

  toggleLocationStatus(location: ParkingLocation): void {
    this.isLoading = true;
    this.parkingService.toggleParkingLocationStatus(location.id).subscribe({
      next: (response) => {
        console.log('Location status updated:', response.message);
        this.loadLocations();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error toggling location status:', error);
        this.isLoading = false;
      }
    });
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingLocation = null;
    this.locationForm.reset();
  }

  onDayToggle(day: string): void {
    const currentDays = this.locationForm.get('operatingDays')?.value || [];
    const dayIndex = currentDays.indexOf(day);
    
    if (dayIndex > -1) {
      currentDays.splice(dayIndex, 1);
    } else {
      currentDays.push(day);
    }
    
    this.locationForm.patchValue({ operatingDays: currentDays });
  }

  isDaySelected(day: string): boolean {
    const selectedDays = this.locationForm.get('operatingDays')?.value || [];
    return selectedDays.includes(day);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.locationForm.controls).forEach(field => {
      const control = this.locationForm.get(field);
      control?.markAsTouched({ onlySelf: true });
    });
  }

  // Helper methods for template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.locationForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.locationForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['maxlength']) return `${fieldName} is too long`;
      if (field.errors['min'] || field.errors['max']) return `${fieldName} value is out of range`;
    }
    return '';
  }

  getStatusBadgeClass(status: string): string {
    return status === 'active' ? 'badge-success' : 'badge-secondary';
  }

  formatOperatingDays(days: string[]): string {
    if (days.length === 7) return 'All Days';
    if (days.length === 0) return 'Closed';
    return days.join(', ');
  }

  trackByLocationId(index: number, location: ParkingLocation): number {
    return location.id;
  }

  formatDate(date: Date): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString() + ' ' + new Date(date).toLocaleTimeString();
  }

  capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
}
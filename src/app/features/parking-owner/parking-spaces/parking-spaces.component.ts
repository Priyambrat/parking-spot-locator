// parking-spaces.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CreateParkingSpaceDto, ParkingOwnerService, ParkingSpace, UpdateParkingSpaceDto, ParkingLocation } from '../../../core/services/parking-owner.service';

@Component({
  selector: 'app-parking-spaces',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './parking-spaces.component.html',
  styleUrls: ['./parking-spaces.component.css']
})
export class ParkingSpacesComponent implements OnInit {
  spaces: ParkingSpace[] = [];
  availableLocations: ParkingLocation[] = []; // NEW: For location dropdown
  isLoading = false;
  
  // Modal state properties
  showAddSpaceDialog = false;
  isEditMode = false;
  editingSpaceId: number | null = null;
  editingSpace: ParkingSpace | null = null; // NEW: Store editing space reference
  
  // Form groups
  parkingSpaceForm!: FormGroup;
  selectedAmenities: string[] = [];
  selectedFiles: File[] = [];

  // Form data options
  slotTypes = [
    { value: 'standard', label: 'Standard' },
    { value: 'compact', label: 'Compact' },
    { value: 'large', label: 'Large Vehicle' },
    { value: 'electric', label: 'Electric Vehicle' },
    { value: 'handicap', label: 'Handicap Accessible' },
    { value: 'premium', label: 'Premium' },
    { value: 'vip', label: 'VIP' },
    { value: 'emergency', label: 'Emergency' },
    { value: 'staff', label: 'Staff' },
    { value: 'economy', label: 'Economy' }
  ];

  amenities = [
    { value: 'covered', label: 'Covered Parking' },
    { value: 'security', label: 'Security Camera' },
    { value: 'lighting', label: 'Well Lit' },
    { value: 'ev_charging', label: 'EV Charging' },
    { value: 'valet', label: 'Valet Service' },
    { value: 'car_wash', label: 'Car Wash' },
    { value: 'cctv', label: 'CCTV' },
    { value: 'wheelchair_access', label: 'Wheelchair Access' },
    { value: 'quick_access', label: 'Quick Access' },
    { value: 'priority_access', label: 'Priority Access' },
    { value: '24_7_access', label: '24/7 Access' },
    { value: 'close_to_entrance', label: 'Close to Entrance' },
    { value: 'emergency_priority', label: 'Emergency Priority' },
    { value: 'staff_access_card', label: 'Staff Access Card Required' }
  ];

  constructor(
    private parkingService: ParkingOwnerService,
    private fb: FormBuilder
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    this.loadSpaces();
    this.loadAvailableLocations(); // NEW: Load locations for dropdown
  }

  private initializeForms(): void {
    this.parkingSpaceForm = this.fb.group({
      slotNumber: ['', [Validators.required]],
      locationId: ['', [Validators.required]], // NEW: Required location selection
      slotType: ['standard', [Validators.required]],
      hourlyRate: [0, [Validators.required, Validators.min(0)]],
      dailyRate: [0, [Validators.required, Validators.min(0)]],
      description: ['', [Validators.required, Validators.minLength(10)]], // This will be specificLocation
      isAvailable: [true]
    });
  }

  // NEW: Load available locations for dropdown
  private loadAvailableLocations(): void {
    this.parkingService.getParkingLocations().subscribe({
      next: (response) => {
        this.availableLocations = response.data;
        console.log('Loaded locations:', this.availableLocations);
      },
      error: (error) => {
        console.error('Error loading locations:', error);
      }
    });
  }

  private loadSpaces(): void {
    this.isLoading = true;
    this.parkingService.getParkingSpaces().subscribe({
      next: (response) => {
        this.spaces = response.data.map(space => {
          let finalStatus: 'available' | 'unavailable' | 'occupied';
          
          if (space.currentBooking && space.currentBooking !== null) {
            // If there's current booking data, it's occupied
            finalStatus = 'occupied';
          } else if (space.status === 'unavailable') {
            // If manually set to unavailable, keep it as unavailable
            finalStatus = 'unavailable';
          } else {
            // Otherwise, it's available
            finalStatus = 'available';
          }
  
          return {
            ...space,
            status: finalStatus, // Now properly typed
            type: space.type || 'standard',
            hourlyRate: space.hourlyRate || 0,
            dailyRate: space.dailyRate || 0,
            amenities: space.amenities || [],
            imageUrls: space.imageUrls || [],
            createdAt: new Date(space.createdAt),
            updatedAt: new Date(space.updatedAt),
            currentBooking: space.currentBooking ? {
              ...space.currentBooking,
              endTime: new Date(space.currentBooking.endTime)
            } : undefined
          };
        });
        this.isLoading = false;
        console.log('Loaded spaces:', this.spaces);
      },
      error: (error) => {
        console.error('Error loading parking spaces:', error);
        this.isLoading = false;
        alert('Error loading parking spaces. Please try again.');
      }
    });
  }
  
  trackBySpaceId(index: number, space: ParkingSpace): number {
    return space.id;
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  // Modal methods
  addSpace(): void {
    this.isEditMode = false;
    this.editingSpaceId = null;
    this.editingSpace = null;
    this.showAddSpaceDialog = true;
    this.resetForm();
  }

  editSpace(space: ParkingSpace): void {
    this.isEditMode = true;
    this.editingSpaceId = space.id;
    this.editingSpace = space; // Store reference
    this.showAddSpaceDialog = true;
    
    // Reset form and selections
    this.selectedAmenities = [];
    this.selectedFiles = [];
    
    console.log('Editing space:', space);
    
    // Fetch the latest data from backend
    this.parkingService.getParkingSpace(space.id).subscribe({
      next: (response) => {
        const latestSpaceData = response.data;
        console.log('Fetched space data:', latestSpaceData);
        
        // UPDATED: Populate form with new structure
        this.parkingSpaceForm.patchValue({
          slotNumber: latestSpaceData.name || '',
          locationId: latestSpaceData.locationId || '', // NEW: Use locationId
          slotType: latestSpaceData.type || 'standard',
          hourlyRate: latestSpaceData.hourlyRate || 0,
          dailyRate: latestSpaceData.dailyRate || 0,
          description: latestSpaceData.specificLocation || '', // NEW: Use specificLocation
          isAvailable: latestSpaceData.status === 'available'
        });

        // Set amenities if they exist
        if (latestSpaceData.amenities && Array.isArray(latestSpaceData.amenities) && latestSpaceData.amenities.length > 0) {
          this.selectedAmenities = [...latestSpaceData.amenities];
          console.log('Setting amenities from backend:', this.selectedAmenities);
        }

        // Set files/images if they exist
        if (latestSpaceData.imageUrls && Array.isArray(latestSpaceData.imageUrls) && latestSpaceData.imageUrls.length > 0) {
          console.log('Existing images:', latestSpaceData.imageUrls);
        }

        setTimeout(() => {
          console.log('Form values after API fetch:', this.parkingSpaceForm.value);
          console.log('Selected amenities after API fetch:', this.selectedAmenities);
        }, 100);
      },
      error: (error) => {
        console.error('Error fetching parking space details:', error);
        
        // Fallback to using the data from the list if API call fails
        console.log('Using fallback data from list');
        this.populateFormWithFallbackData(space);
        
        alert('Could not fetch latest data. Using cached data instead.');
      }
    });
  }

  // UPDATED: Fallback method with new structure
  private populateFormWithFallbackData(space: ParkingSpace): void {
    this.parkingSpaceForm.patchValue({
      slotNumber: space.name || '',
      locationId: space.locationId || '', // NEW: Use locationId
      slotType: space.type || 'standard',
      hourlyRate: space.hourlyRate || 0,
      dailyRate: space.dailyRate || 0,
      description: space.specificLocation || '', // NEW: Use specificLocation
      isAvailable: space.status === 'available'
    });

    if (space.amenities && Array.isArray(space.amenities) && space.amenities.length > 0) {
      this.selectedAmenities = [...space.amenities];
    }
  }

  onCancelAddSpace(): void {
    this.showAddSpaceDialog = false;
    this.isEditMode = false;
    this.editingSpaceId = null;
    this.editingSpace = null;
    this.resetForm();
  }

  onSubmitParkingSpace(): void {
    if (this.parkingSpaceForm.valid) {
      const formData = this.parkingSpaceForm.value;
      
      if (this.isEditMode && this.editingSpaceId) {
        this.updateExistingSpace(formData);
      } else {
        this.createNewSpace(formData);
      }
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.parkingSpaceForm.controls).forEach(key => {
        this.parkingSpaceForm.get(key)?.markAsTouched();
      });
    }
  }

  // UPDATED: Create space with new structure
  private createNewSpace(formData: any): void {
    const newSpace: CreateParkingSpaceDto = {
      name: formData.slotNumber,
      locationId: formData.locationId, // NEW: Required locationId
      specificLocation: formData.description || undefined, // NEW: Use specificLocation
      type: formData.slotType || 'standard',
      hourlyRate: formData.hourlyRate || 0,
      dailyRate: formData.dailyRate || 0,
      amenities: this.selectedAmenities,
      imageUrls: [], // Will be populated after file upload
      isAvailable: formData.isAvailable !== false
    };

    console.log('Creating space with data:', newSpace);
    console.log('Selected amenities:', this.selectedAmenities);
    console.log('Selected files:', this.selectedFiles);

    this.parkingService.createParkingSpace(newSpace).subscribe({
      next: (response) => {
        const createdSpace: ParkingSpace = {
          ...response.data,
          createdAt: new Date(response.data.createdAt),
          updatedAt: new Date(response.data.updatedAt),
          currentBooking: response.data.currentBooking ? {
            ...response.data.currentBooking,
            endTime: new Date(response.data.currentBooking.endTime)
          } : undefined
        };
        this.spaces.push(createdSpace);
        this.onCancelAddSpace();
        console.log('Space created successfully');
        alert('Parking space created successfully!');
      },
      error: (error) => {
        console.error('Error creating space:', error);
        alert(error.error?.message || 'Error creating parking space. Please try again.');
      }
    });
  }

  // UPDATED: Update space with new structure
  private updateExistingSpace(formData: any): void {
    if (!this.editingSpaceId) return;

    const updateData: UpdateParkingSpaceDto = {
      name: formData.slotNumber,
      locationId: formData.locationId, // NEW: Can change location
      specificLocation: formData.description || undefined, // NEW: Use specificLocation
      type: formData.slotType || 'standard',
      hourlyRate: formData.hourlyRate || 0,
      dailyRate: formData.dailyRate || 0,
      amenities: this.selectedAmenities,
      imageUrls: [], // Will be populated after file upload
      status: formData.isAvailable ? 'available' : 'unavailable'
    };

    console.log('Updating space with data:', updateData);
    console.log('Selected amenities:', this.selectedAmenities);

    this.parkingService.updateParkingSpace(this.editingSpaceId, updateData).subscribe({
      next: (response) => {
        const index = this.spaces.findIndex(s => s.id === this.editingSpaceId);
        if (index !== -1) {
          this.spaces[index] = {
            ...response.data,
            createdAt: new Date(response.data.createdAt),
            updatedAt: new Date(response.data.updatedAt),
            currentBooking: response.data.currentBooking ? {
              ...response.data.currentBooking,
              endTime: new Date(response.data.currentBooking.endTime)
            } : undefined
          };
        }
        this.onCancelAddSpace();
        console.log('Space updated successfully');
        alert('Parking space updated successfully!');
      },
      error: (error) => {
        console.error('Error updating space:', error);
        alert(error.error?.message || 'Error updating parking space. Please try again.');
      }
    });
  }

  private resetForm(): void {
    this.parkingSpaceForm.reset({
      slotNumber: '',
      locationId: '', // NEW: Reset locationId
      slotType: 'standard',
      hourlyRate: 0,
      dailyRate: 0,
      description: '',
      isAvailable: true
    });
    this.selectedAmenities = [];
    this.selectedFiles = [];
  }

  // Amenities handling
  onAmenityChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    
    if (target.checked) {
      this.selectedAmenities.push(value);
    } else {
      this.selectedAmenities = this.selectedAmenities.filter(amenity => amenity !== value);
    }
  }

  // File handling
  onFileSelect(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files) {
      this.selectedFiles = Array.from(target.files);
    }
  }

  getFileUploadText(): string {
    if (this.selectedFiles.length === 0) {
      return 'No files selected';
    } else if (this.selectedFiles.length === 1) {
      return `1 file selected: ${this.selectedFiles[0].name}`;
    } else {
      return `${this.selectedFiles.length} files selected`;
    }
  }

  toggleStatus(space: ParkingSpace): void {
    if (space.status === 'occupied') {
      alert('Cannot toggle status of an occupied parking space');
      return;
    }

    const previousStatus = space.status;
    
    this.parkingService.toggleParkingSpaceStatus(space.id).subscribe({
      next: (response) => {
        const index = this.spaces.findIndex(s => s.id === space.id);
        if (index !== -1) {
          this.spaces[index] = {
            ...response.data,
            createdAt: new Date(response.data.createdAt),
            updatedAt: new Date(response.data.updatedAt),
            currentBooking: response.data.currentBooking ? {
              ...response.data.currentBooking,
              endTime: new Date(response.data.currentBooking.endTime)
            } : undefined
          };
        }
        console.log(`Space ${space.name} status changed from ${previousStatus} to ${response.data.status}`);
      },
      error: (error) => {
        console.error('Error updating space status:', error);
        alert('Error updating space status. Please try again.');
      }
    });
  }

  deleteSpace(space: ParkingSpace): void {
    if (space.status === 'occupied') {
      alert('Cannot delete an occupied parking space');
      return;
    }

    const confirmDelete = confirm(`Are you sure you want to delete parking space ${space.name}?`);
    
    if (confirmDelete) {
      this.parkingService.deleteParkingSpace(space.id).subscribe({
        next: (response) => {
          this.spaces = this.spaces.filter(s => s.id !== space.id);
          console.log(`Space ${space.name} deleted successfully`);
          alert('Parking space deleted successfully!');
        },
        error: (error) => {
          console.error('Error deleting space:', error);
          alert(error.error?.message || 'Error deleting parking space. Please try again.');
        }
      });
    }
  }

  // UPDATED: Utility methods for filtering/sorting with new structure
  getAvailableSpaces(): ParkingSpace[] {
    return this.spaces.filter(space => space.status === 'available');
  }

  getOccupiedSpaces(): ParkingSpace[] {
    return this.spaces.filter(space => space.status === 'occupied');
  }

  getUnavailableSpaces(): ParkingSpace[] {
    return this.spaces.filter(space => space.status === 'unavailable');
  }

  // NEW: Get spaces by locationId instead of location string
  getSpacesByLocationId(locationId: number): ParkingSpace[] {
    return this.spaces.filter(space => space.locationId === locationId);
  }

  // NEW: Get spaces by location name
  getSpacesByLocationName(locationName: string): ParkingSpace[] {
    return this.spaces.filter(space => space.locationName === locationName);
  }

  handleSpaceStatusChange(spaceId: number, newStatus: 'available' | 'unavailable' | 'occupied', bookingInfo?: any): void {
    const space = this.spaces.find(s => s.id === spaceId);
    if (space) {
      space.status = newStatus;
      space.updatedAt = new Date();
      
      if (newStatus === 'occupied' && bookingInfo) {
        space.currentBooking = {
          ...bookingInfo,
          endTime: new Date(bookingInfo.endTime)
        };
      } else if (newStatus !== 'occupied') {
        space.currentBooking = undefined;
      }
    }
  }

  refreshSpaces(): void {
    this.loadSpaces();
  }

  // NEW: Get location name by ID (helper method)
  getLocationNameById(locationId: number): string {
    const location = this.availableLocations.find(loc => loc.id === locationId);
    return location ? location.name : 'Unknown Location';
  }
}
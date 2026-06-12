import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import * as L from 'leaflet';
import { UserService, ParkingLocationsResponseDto } from '../../../core/services/user.service';
import { ParkingSpacesModalComponent } from '../parking-spaces-modal/parking-spaces-modal.component';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'assets/marker-icon-2x.png',
  iconUrl: 'assets/marker-icon.png',
  shadowUrl: 'assets/marker-shadow.png',
});

// Interfaces for backward compatibility
interface ParkingLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  availableSlots: number;
  totalSlots: number;
  hourlyRate: number;
  dailyRate: number;
  amenities: string[];
  rating: number;
  distance: number;
  isOpen24x7: boolean;
  openTime?: string;
  closeTime?: string;
  images: string[];
}

interface SearchResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  type: 'place' | 'address' | 'landmark';
}

interface SearchSuggestion {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface Filters {
  minPrice: number;
  maxPrice: number;
  maxDistance: number;
  vehicleType: string;
  amenities: string[];
  availabilityOnly: boolean;
}

@Component({
  selector: 'app-find-parking',
  standalone: true,
  imports: [CommonModule, FormsModule, ParkingSpacesModalComponent],
  templateUrl: './find-parking.component.html',
  styleUrls: ['./find-parking.component.css']
})
export class FindParkingComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

  // Leaflet Map configuration
  private map!: L.Map;
  private markersLayer!: L.LayerGroup;
  private userMarker: L.Marker | null = null;
  private routingControl: any = null;
  
  mapZoom = 14;
  mapCenter: [number, number] = [19.0760, 72.8777]; // Mumbai
  userLocation: [number, number] | null = null;
  
  // Search and filtering
  searchQuery = '';
  searchSuggestions: SearchSuggestion[] = [];
  searchResults: SearchResult[] = [];
  showSearchSuggestions = false;
  highlightedSuggestion = -1;
  
  private searchSubject = new Subject<string>();
  private realTimeUpdateInterval: any;
  
  quickFilters = [
    { label: 'Available Now', value: 'available' },
    { label: 'Under ₹50/hr', value: 'cheap' },
    { label: 'Covered', value: 'covered' },
    { label: 'EV Charging', value: 'ev_charging' },
    { label: 'Premium', value: 'premium' }
  ];

  selectedQuickFilters: string[] = [];
  showAdvancedFilters = false;

  filters: Filters = {
    minPrice: 0,
    maxPrice: 0,
    maxDistance: 0,
    vehicleType: '',
    amenities: [],
    availabilityOnly: false
  };

  availableAmenities = [
    { label: 'Covered Parking', value: 'covered' },
    { label: 'Security Camera', value: 'security' },
    { label: 'EV Charging', value: 'ev_charging' },
    { label: 'Valet Service', value: 'valet' },
    { label: 'Wheelchair Access', value: 'wheelchair' },
    { label: 'Well Lit', value: 'lighting' },
    { label: '24x7 Access', value: '24x7' }
  ];

  // UI state
  showListView = false;
  showTraffic = false;
  isLoadingLocation = false;
  isLoadingLocations = false;
  selectedLocation: ParkingLocation | null = null;
  listSortBy = 'distance';

  // Modal state
  showParkingModal = false;
  selectedLocationForModal: ParkingLocationsResponseDto | null = null;

  // Data
  allParkingLocations: ParkingLocation[] = [];
  filteredParkingLocations: ParkingLocation[] = [];

  // Toast
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  // Amenity labels
  amenityLabels: { [key: string]: string } = {
    covered: 'Covered',
    security: 'Security',
    ev_charging: 'EV Charging',
    valet: 'Valet',
    wheelchair: 'Wheelchair',
    lighting: 'Well Lit',
    premium: 'Premium',
    '24x7': '24x7'
  };

  constructor(
    private router: Router,
    private userService: UserService
  ) {
    // Expose component to global scope for popup buttons
    (window as any).findParkingComponent = this;
  }

  ngOnInit() {
    this.initializeSearchSubscription();
    this.loadParkingLocations();
    this.startRealTimeUpdates();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.initializeMap();
      this.getCurrentLocation();
    }, 0);
  }

  ngOnDestroy() {
    this.searchSubject.complete();
    if (this.realTimeUpdateInterval) {
      clearInterval(this.realTimeUpdateInterval);
    }
    if (this.map) {
      this.map.remove();
    }
    // Clean up global reference
    delete (window as any).findParkingComponent;
  }

  // Load parking locations from API
  private loadParkingLocations() {
    this.isLoadingLocations = true;
    
    this.userService.getAllParkingLocations().subscribe({
      next: (response) => {
        debugger
        // Handle both wrapped and direct responses
        const apiLocations = response?.data || response || [];
        this.allParkingLocations = this.convertApiToLocalFormat(apiLocations);
        this.calculateDistancesOnly();
        this.isLoadingLocations = false;
        
        // Add markers if map is ready
        if (this.markersLayer) {
          this.addParkingMarkers();
        }
      },
      error: (error) => {
        console.error('Error loading parking locations:', error);
        this.showToastMessage('Failed to load parking locations', 'error');
        this.isLoadingLocations = false;
        // Fallback to mock data
        this.loadMockData();
      }
    });
  }

  // Convert API response to local format for backward compatibility
  // Convert API response to local format for backward compatibility
private convertApiToLocalFormat(apiLocations: any[]): ParkingLocation[] {
  return apiLocations
    .filter(location =>
      location.latitude != null && location.longitude != null &&
      !isNaN(location.latitude) && !isNaN(location.longitude)
    )
    .map(location => ({
      id: location.id.toString(),
      name: location.name,
      address: location.address,
      lat: location.latitude,
      lng: location.longitude,
      // Use status instead of availableSpaces/totalSpaces
      availableSlots: location.status === 'active' ? 50 : 0, // Mock available slots based on status
      totalSlots: 100, // Mock total slots
      hourlyRate: location.hourlyRate ?? 50, // Default rate if not provided
      dailyRate: location.dailyRate ?? 400, // Default daily rate
      amenities: location.amenities || [],
      rating: location.rating ?? 4.0, // Default rating
      distance: 0,
      isOpen24x7: location.isOpen24x7 ?? false,
      openTime: location.openingTime || location.openTime,
      closeTime: location.closingTime || location.closeTime,
      images: location.images || []
    }));
}

  // Fallback mock data
  private loadMockData() {
    this.allParkingLocations = [
      {
        id: '1',
        name: 'Phoenix Marketcity Parking',
        address: 'LBS Marg, Kurla West, Mumbai, Maharashtra 400070',
        lat: 19.0855,
        lng: 72.8842,
        availableSlots: 45,
        totalSlots: 100,
        hourlyRate: 60,
        dailyRate: 480,
        amenities: ['covered', 'security', 'ev_charging', 'valet'],
        rating: 4.5,
        distance: 0,
        isOpen24x7: false,
        openTime: '06:00',
        closeTime: '23:00',
        images: ['phoenix1.jpg', 'phoenix2.jpg']
      },
      {
        id: '2',
        name: 'Palladium Mall Parking',
        address: 'High Street Phoenix, Senapati Bapat Marg, Lower Parel, Mumbai',
        lat: 19.0145,
        lng: 72.8273,
        availableSlots: 23,
        totalSlots: 80,
        hourlyRate: 80,
        dailyRate: 640,
        amenities: ['covered', 'security', 'wheelchair', 'lighting'],
        rating: 4.3,
        distance: 0,
        isOpen24x7: false,
        openTime: '07:00',
        closeTime: '22:00',
        images: ['palladium1.jpg']
      },
      {
        id: '3',
        name: 'BKC Corporate Parking',
        address: 'Bandra Kurla Complex, Bandra East, Mumbai, Maharashtra 400051',
        lat: 19.0596,
        lng: 72.8656,
        availableSlots: 67,
        totalSlots: 150,
        hourlyRate: 100,
        dailyRate: 800,
        amenities: ['covered', 'security', 'ev_charging', 'premium', '24x7'],
        rating: 4.7,
        distance: 0,
        isOpen24x7: true,
        images: ['bkc1.jpg', 'bkc2.jpg', 'bkc3.jpg']
      },
      {
        id: '4',
        name: 'Airport Terminal Parking',
        address: 'Chhatrapati Shivaji International Airport, Andheri East, Mumbai',
        lat: 19.0896,
        lng: 72.8656,
        availableSlots: 120,
        totalSlots: 200,
        hourlyRate: 50,
        dailyRate: 400,
        amenities: ['covered', 'security', 'wheelchair', 'lighting', '24x7'],
        rating: 4.2,
        distance: 0,
        isOpen24x7: true,
        images: ['airport1.jpg']
      },
      {
        id: '5',
        name: 'Linking Road Shopping Parking',
        address: 'Linking Road, Bandra West, Mumbai, Maharashtra 400050',
        lat: 19.0544,
        lng: 72.8252,
        availableSlots: 0,
        totalSlots: 40,
        hourlyRate: 40,
        dailyRate: 320,
        amenities: ['security', 'lighting'],
        rating: 3.8,
        distance: 0,
        isOpen24x7: false,
        openTime: '08:00',
        closeTime: '22:00',
        images: ['linking1.jpg']
      },
      {
        id: '6',
        name: 'Worli Sea Face Parking',
        address: 'Dr Annie Besant Road, Worli, Mumbai, Maharashtra 400018',
        lat: 19.0176,
        lng: 72.8181,
        availableSlots: 15,
        totalSlots: 30,
        hourlyRate: 45,
        dailyRate: 360,
        amenities: ['lighting', 'security'],
        rating: 4.0,
        distance: 0,
        isOpen24x7: false,
        openTime: '06:00',
        closeTime: '20:00',
        images: ['worli1.jpg']
      },
      {
        id: '7',
        name: 'Inorbit Mall Parking',
        address: 'Link Road, Malad West, Mumbai, Maharashtra 400064',
        lat: 19.1876,
        lng: 72.8338,
        availableSlots: 89,
        totalSlots: 120,
        hourlyRate: 70,
        dailyRate: 560,
        amenities: ['covered', 'security', 'ev_charging', 'valet'],
        rating: 4.4,
        distance: 0,
        isOpen24x7: false,
        openTime: '07:00',
        closeTime: '23:00',
        images: ['inorbit1.jpg']
      },
      {
        id: '8',
        name: 'Express Towers Parking',
        address: 'Nariman Point, Mumbai, Maharashtra 400021',
        lat: 18.9286,
        lng: 72.8265,
        availableSlots: 34,
        totalSlots: 60,
        hourlyRate: 120,
        dailyRate: 960,
        amenities: ['covered', 'security', 'premium', 'valet'],
        rating: 4.6,
        distance: 0,
        isOpen24x7: false,
        openTime: '06:00',
        closeTime: '22:00',
        images: ['express1.jpg']
      }
    ];
    this.calculateDistancesOnly();
    if (this.markersLayer) {
      this.addParkingMarkers();
    }
  }

  private calculateDistancesOnly() {
    const userLoc = this.userLocation ? 
      { lat: this.userLocation[0] as number, lng: this.userLocation[1] as number } : 
      { lat: this.mapCenter[0] as number, lng: this.mapCenter[1] as number };
    
    this.allParkingLocations.forEach(location => {
      // Skip distance calculation for locations with invalid coordinates
      if (location.lat == null || location.lng == null || 
          isNaN(location.lat) || isNaN(location.lng) ||
          location.lat === 0 || location.lng === 0) {
        location.distance = Infinity; // Set to infinity so it appears at the end
        return;
      }
      
      location.distance = this.calculateDistance(
        userLoc,
        { lat: location.lat, lng: location.lng }
      );
    });
    
    this.allParkingLocations.sort((a, b) => a.distance - b.distance);
    this.filteredParkingLocations = [...this.allParkingLocations];
  }

  private initializeMap() {
    console.log('Initializing map...', this.mapContainer);
    
    // Initialize the map
    this.map = L.map(this.mapContainer.nativeElement).setView(this.mapCenter, this.mapZoom);
    
    // Initialize markers layer
    this.markersLayer = L.layerGroup().addTo(this.map);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.map);
    
    console.log('Map initialized');
  }

  private addParkingMarkers() {
    if (!this.markersLayer) return;
    
    this.markersLayer.clearLayers();

    this.filteredParkingLocations.forEach(location => {
      // Skip locations with invalid coordinates
      if (location.lat == null || location.lng == null || 
          isNaN(location.lat) || isNaN(location.lng) ||
          location.lat === 0 || location.lng === 0) {
        console.warn(`Skipping location ${location.id} with invalid coordinates: lat=${location.lat}, lng=${location.lng}`);
        return;
      }
      
      const marker = this.createParkingMarker(location);
      this.markersLayer.addLayer(marker);
    });
  }

  private createParkingMarker(location: ParkingLocation): L.Marker {
    // Additional validation to prevent invalid coordinates
    if (location.lat == null || location.lng == null || 
        isNaN(location.lat) || isNaN(location.lng) ||
        location.lat === 0 || location.lng === 0) {
      console.warn(`Invalid coordinates for location ${location.id}: lat=${location.lat}, lng=${location.lng}`);
      // Return a marker at a default location (Mumbai center) as fallback
      return L.marker([19.0760, 72.8777], { 
        icon: this.createParkingIcon(false, false, 0) 
      });
    }

    const isAvailable = location.availableSlots > 0;
    const isSelected = this.selectedLocation?.id === location.id;
    
    const icon = this.createParkingIcon(isAvailable, isSelected, location.hourlyRate);
    
    const marker = L.marker([location.lat, location.lng], { icon })
      .bindPopup(this.createPopupContent(location), {
        maxWidth: 300,
        className: 'parking-popup'
      });

    marker.on('click', () => {
      this.selectParkingLocation(location);
    });

    return marker;
  }

  private createParkingIcon(isAvailable: boolean, isSelected: boolean, price: number): L.DivIcon {
    const backgroundColor = isAvailable ? (isSelected ? '#1d4ed8' : '#3b82f6') : '#ef4444';
    const borderColor = isSelected ? '#1e40af' : '#ffffff';
    
    return L.divIcon({
      html: `
        <div style="
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: ${backgroundColor};
          border: 2px solid ${borderColor};
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 10px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">
          <div style="font-size: 8px;">P</div>
          <div style="font-size: 6px;">₹${price}</div>
        </div>
      `,
      className: 'parking-marker',
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });
  }

  private createPopupContent(location: ParkingLocation): string {
    const availabilityClass = this.getAvailabilityClass(location);
    const openStatus = this.getOpenStatus(location);
    
    return `
      <div class="parking-popup-content">
        <h3>${location.name}</h3>
        <p class="address">${location.address}</p>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">Available:</span>
            <span class="value availability ${availabilityClass}">
              ${location.availableSlots}/${location.totalSlots}
            </span>
          </div>
          <div class="info-item">
            <span class="label">Hours:</span>
            <span class="value">
              <span class="info-icon">⏰</span>
              ${location.openTime || 'N/A'} - ${location.closeTime || 'N/A'}
            </span>
          </div>
          <div class="info-item">
            <span class="label">Rating:</span>
            <span class="value">⭐ ${location.rating}</span>
          </div>
          <div class="info-item">
            <span class="label">Status:</span>
            <span class="value">${openStatus}</span>
          </div>
        </div>
        <div class="amenities">
          ${location.amenities.map(amenity => 
            `<span class="amenity-tag">${this.getAmenityLabel(amenity)}</span>`
          ).join('')}
        </div>
        <div class="popup-actions">
          <button onclick="window.findParkingComponent.getDirections('${location.id}')" 
                  class="btn btn-primary btn-sm">
            Directions
          </button>
          <button onclick="window.findParkingComponent.openParkingModal('${location.id}')" 
                  class="btn btn-success btn-sm">
            View Spaces
          </button>
        </div>
      </div>
    `;
  }

  // Open parking spaces modal
  openParkingModal(locationId: string) {
    const location = this.allParkingLocations.find(loc => loc.id === locationId);
    if (!location) return;

    // Convert to API format for modal
    this.selectedLocationForModal = {
      id: parseInt(locationId),
      name: location.name,
      address: location.address,
      lat: location.lat,
      lng: location.lng,
      city: '', // Extract from address if needed
      state: '',
      postalCode: '',
      country: '',
      description: '',
      amenities: location.amenities,
      totalSpaces: location.totalSlots,
      availableSpaces: location.availableSlots,
      hourlyRate: location.hourlyRate,
      dailyRate: location.dailyRate,
      rating: location.rating,
      isActive: true,
      openTime: location.openTime,
      closeTime: location.closeTime,
      isOpen24x7: location.isOpen24x7,
      images: location.images,
      createdAt: '',
      updatedAt: ''
    };

    this.showParkingModal = true;
  }

  closeParkingModal() {
    this.showParkingModal = false;
    this.selectedLocationForModal = null;
  }

  onBookingSuccess(booking: any) {
    this.showToastMessage('Booking created successfully!', 'success');
    // Navigate to booking details or update UI as needed
    console.log('Booking created:', booking);
  }

  private initializeSearchSubscription() {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      this.generateSearchSuggestions(query);
    });
  }

  // Location methods
  async getCurrentLocation() {
    this.isLoadingLocation = true;
    
    try {
      const position = await this.getCurrentPosition();
      this.userLocation = [position.coords.latitude, position.coords.longitude];
      this.mapCenter = this.userLocation;
      
      // Update map view
      if (this.map) {
        this.map.setView(this.userLocation, this.mapZoom);
      }
      
      // Add user location marker
      this.addUserLocationMarker();
      
      this.calculateDistances();
      this.showToastMessage('Location found successfully', 'success');
    } catch (error) {
      console.error('Error getting location:', error);
      this.showToastMessage('Could not get your location', 'warning');
      this.calculateDistances();
    } finally {
      this.isLoadingLocation = false;
    }
  }

  private addUserLocationMarker() {
    if (this.userMarker) {
      this.map.removeLayer(this.userMarker);
    }

    if (this.userLocation) {
      const userIcon = L.divIcon({
        html: `
          <div style="
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: #3B82F6;
            border: 3px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          ">
            <div style="
              width: 8px;
              height: 8px;
              border-radius: 50%;
              background: white;
              margin: 3px auto;
              margin-top: 3px;
            "></div>
          </div>
        `,
        className: 'user-location-marker',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });

      this.userMarker = L.marker(this.userLocation, { icon: userIcon })
        .bindPopup('Your Location')
        .addTo(this.map);
    }
  }

  private getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    });
  }

  private calculateDistances() {
    const userLoc = this.userLocation ? 
      { lat: this.userLocation[0] as number, lng: this.userLocation[1] as number } : 
      { lat: this.mapCenter[0] as number, lng: this.mapCenter[1] as number };
    
    this.allParkingLocations.forEach(location => {
      location.distance = this.calculateDistance(
        userLoc,
        { lat: location.lat, lng: location.lng }
      );
    });
    
    this.sortLocationsByDistance();
  }

  private calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number }
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLng = this.toRad(point2.lng - point1.lng);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.toRad(point1.lat)) * Math.cos(this.toRad(point2.lat)) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRad(value: number): number {
    return value * Math.PI / 180;
  }

  private sortLocationsByDistance() {
    this.allParkingLocations.sort((a, b) => a.distance - b.distance);
    this.applyFilters();
  }

  // Search methods
  onSearchInput() {
    this.searchSubject.next(this.searchQuery);
    this.showSearchSuggestions = true;
  }

  private generateSearchSuggestions(query: string) {
    if (!query.trim()) {
      this.searchSuggestions = [];
      return;
    }

    // Mock search suggestions - replace with actual API call
    const mockSuggestions: SearchSuggestion[] = [
      {
        name: 'Bandra Kurla Complex',
        address: 'BKC, Bandra East, Mumbai',
        lat: 19.0596,
        lng: 72.8656
      },
      {
        name: 'Phoenix Marketcity',
        address: 'LBS Marg, Kurla West, Mumbai',
        lat: 19.0855,
        lng: 72.8842
      },
      {
        name: 'Lower Parel',
        address: 'Lower Parel, Mumbai',
        lat: 19.0145,
        lng: 72.8273
      },
      {
        name: 'Nariman Point',
        address: 'Nariman Point, Mumbai',
        lat: 18.9286,
        lng: 72.8265
      },
      {
        name: 'Andheri East',
        address: 'Andheri East, Mumbai',
        lat: 19.1136,
        lng: 72.8697
      }
    ];

    this.searchSuggestions = mockSuggestions.filter(suggestion =>
      suggestion.name.toLowerCase().includes(query.toLowerCase()) ||
      suggestion.address.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);
  }

  selectSuggestion(suggestion: SearchSuggestion) {
    this.searchQuery = suggestion.name;
    this.showSearchSuggestions = false;
    this.mapCenter = [suggestion.lat, suggestion.lng];
    if (this.map) {
      this.map.setView(this.mapCenter, 15);
    }
    this.searchNearLocation(suggestion.lat, suggestion.lng);
  }

  performSearch() {
    if (!this.searchQuery.trim()) return;
    
    this.showSearchSuggestions = false;
    this.isLoadingLocations = true;
    
    // Use search API if available
    if (this.userLocation) {
      this.userService.searchParkingLocations(
        this.searchQuery,
        this.userLocation[0],
        this.userLocation[1],
        10
      ).subscribe({
        next: (response) => {
          // Handle both wrapped and direct responses
          const apiLocations = response?.data || response || [];
          this.allParkingLocations = this.convertApiToLocalFormat(apiLocations);
          this.calculateDistancesOnly();
          this.isLoadingLocations = false;
          this.addParkingMarkers();
        },
        error: (error) => {
          console.error('Search error:', error);
          this.isLoadingLocations = false;
          this.searchNearLocation(this.mapCenter[0], this.mapCenter[1]);
        }
      });
    } else {
      setTimeout(() => {
        this.searchNearLocation(this.mapCenter[0], this.mapCenter[1]);
        this.isLoadingLocations = false;
      }, 1000);
    }
  }

  private searchNearLocation(lat: number, lng: number) {
    const searchCenter = { lat, lng };
    this.allParkingLocations.forEach(location => {
      location.distance = this.calculateDistance(
        searchCenter,
        { lat: location.lat, lng: location.lng }
      );
    });
    
    this.applyFilters();
    this.showToastMessage(`Found ${this.filteredParkingLocations.length} parking locations`, 'success');
  }

  clearSearch() {
    this.searchQuery = '';
    this.searchSuggestions = [];
    this.showSearchSuggestions = false;
    this.searchResults = [];
    this.calculateDistances();
  }

  @HostListener('keydown', ['$event'])
  onSearchKeydown(event: KeyboardEvent) {
    if (!this.showSearchSuggestions || this.searchSuggestions.length === 0) return;
    
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.highlightedSuggestion = Math.min(
          this.highlightedSuggestion + 1,
          this.searchSuggestions.length - 1
        );
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.highlightedSuggestion = Math.max(this.highlightedSuggestion - 1, -1);
        break;
      case 'Enter':
        event.preventDefault();
        if (this.highlightedSuggestion >= 0) {
          this.selectSuggestion(this.searchSuggestions[this.highlightedSuggestion]);
        } else {
          this.performSearch();
        }
        break;
      case 'Escape':
        this.showSearchSuggestions = false;
        this.highlightedSuggestion = -1;
        break;
    }
  }

  // Filter methods
  toggleQuickFilter(filterValue: string) {
    const index = this.selectedQuickFilters.indexOf(filterValue);
    if (index > -1) {
      this.selectedQuickFilters.splice(index, 1);
    } else {
      this.selectedQuickFilters.push(filterValue);
    }
    this.applyQuickFilters();
  }

  private applyQuickFilters() {
    let filtered = [...this.allParkingLocations];
    
    this.selectedQuickFilters.forEach(filter => {
      switch (filter) {
        case 'available':
          filtered = filtered.filter(loc => loc.availableSlots > 0);
          break;
        case 'cheap':
          filtered = filtered.filter(loc => loc.hourlyRate < 50);
          break;
        case 'covered':
          filtered = filtered.filter(loc => loc.amenities.includes('covered'));
          break;
        case 'ev_charging':
          filtered = filtered.filter(loc => loc.amenities.includes('ev_charging'));
          break;
        case 'premium':
          filtered = filtered.filter(loc => loc.amenities.includes('premium'));
          break;
      }
    });
    
    this.filteredParkingLocations = filtered;
    this.addParkingMarkers();
  }

  toggleFilters() {
    this.showAdvancedFilters = !this.showAdvancedFilters;
  }

  onAmenityFilterChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    
    if (target.checked) {
      if (!this.filters.amenities.includes(value)) {
        this.filters.amenities.push(value);
      }
    } else {
      this.filters.amenities = this.filters.amenities.filter(a => a !== value);
    }
  }

  applyFilters() {
    let filtered = [...this.allParkingLocations];
    
    // Apply quick filters first
    this.selectedQuickFilters.forEach(filter => {
      switch (filter) {
        case 'available':
          filtered = filtered.filter(loc => loc.availableSlots > 0);
          break;
        case 'cheap':
          filtered = filtered.filter(loc => loc.hourlyRate < 50);
          break;
        case 'covered':
          filtered = filtered.filter(loc => loc.amenities.includes('covered'));
          break;
        case 'ev_charging':
          filtered = filtered.filter(loc => loc.amenities.includes('ev_charging'));
          break;
        case 'premium':
          filtered = filtered.filter(loc => loc.amenities.includes('premium'));
          break;
      }
    });
    
    // Apply advanced filters
    if (this.filters.minPrice > 0) {
      filtered = filtered.filter(loc => loc.hourlyRate >= this.filters.minPrice);
    }
    
    if (this.filters.maxPrice > 0) {
      filtered = filtered.filter(loc => loc.hourlyRate <= this.filters.maxPrice);
    }
    
    if (this.filters.maxDistance > 0) {
      filtered = filtered.filter(loc => loc.distance <= this.filters.maxDistance);
    }
    
    if (this.filters.amenities.length > 0) {
      filtered = filtered.filter(loc => 
        this.filters.amenities.every(amenity => loc.amenities.includes(amenity))
      );
    }
    
    this.filteredParkingLocations = filtered;
    
    // Only add markers if map is initialized
    if (this.markersLayer) {
      this.addParkingMarkers();
    }
    
    this.showToastMessage(`Showing ${filtered.length} parking locations`, 'success');
  }

  resetFilters() {
    this.selectedQuickFilters = [];
    this.filters = {
      minPrice: 0,
      maxPrice: 0,
      maxDistance: 0,
      vehicleType: '',
      amenities: [],
      availabilityOnly: false
    };
    this.filteredParkingLocations = [...this.allParkingLocations];
    this.addParkingMarkers();
    this.showToastMessage('Filters reset', 'success');
  }

  // Map interaction methods
  selectParkingLocation(location: ParkingLocation) {
    this.selectedLocation = location;
    this.mapCenter = [location.lat, location.lng];
    if (this.map) {
      this.map.setView(this.mapCenter, 16);
    }
    this.addParkingMarkers(); // Refresh markers to show selection
  }

  selectParkingLocationFromList(location: ParkingLocation) {
    this.selectParkingLocation(location);
  }

  closeInfoWindow() {
    this.selectedLocation = null;
    this.clearDirections();
    this.addParkingMarkers();
  }

  clearDirections() {
    if (this.routingControl) {
      this.map.removeControl(this.routingControl);
      this.routingControl = null;
    }
  }

  // Map controls
  toggleMapType() {
    // Switch between different tile layers
    this.map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        this.map.removeLayer(layer);
      }
    });

    // Add satellite view (using Esri satellite)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '© Esri'
    }).addTo(this.map);
  }

  toggleTraffic() {
    this.showTraffic = !this.showTraffic;
    // Note: Traffic layer would require additional service
    this.showToastMessage('Traffic layer not available with OpenStreetMap', 'warning');
  }

  centerOnUser() {
    if (this.userLocation) {
      this.mapCenter = this.userLocation;
      if (this.map) {
        this.map.setView(this.userLocation, 14);
      }
    } else {
      this.getCurrentLocation();
    }
  }

  toggleListView() {
    this.showListView = !this.showListView;
  }

  // Sorting and list methods
  sortLocationsList() {
    this.applyFilters();
  }

  getSortedLocations(): ParkingLocation[] {
    const locations = [...this.filteredParkingLocations];
    
    switch (this.listSortBy) {
      case 'distance':
        return locations.sort((a, b) => a.distance - b.distance);
      case 'price':
        return locations.sort((a, b) => a.hourlyRate - b.hourlyRate);
      case 'rating':
        return locations.sort((a, b) => b.rating - a.rating);
      case 'availability':
        return locations.sort((a, b) => b.availableSlots - a.availableSlots);
      default:
        return locations;
    }
  }

  // Utility methods
  getAmenityLabel(amenity: string): string {
    return this.amenityLabels[amenity] || amenity;
  }

  getAvailabilityClass(location: ParkingLocation): string {
    const percentage = (location.availableSlots / location.totalSlots) * 100;
    if (percentage === 0) return 'full';
    if (percentage <= 25) return 'low';
    if (percentage <= 50) return 'medium';
    return 'high';
  }

  getAvailabilityText(location: ParkingLocation): string {
    const percentage = (location.availableSlots / location.totalSlots) * 100;
    if (percentage === 0) return 'Full';
    if (percentage <= 25) return 'Low';
    if (percentage <= 50) return 'Medium';
    return 'High';
  }

  getOpenStatus(location: ParkingLocation): string {
    if (location.isOpen24x7) return '24x7';
    
    const now = new Date();
    const currentTime = now.getHours() * 100 + now.getMinutes();
    
    if (location.openTime && location.closeTime) {
      const [openHour, openMin] = location.openTime.split(':').map(Number);
      const [closeHour, closeMin] = location.closeTime.split(':').map(Number);
      const openTime = openHour * 100 + openMin;
      const closeTime = closeHour * 100 + closeMin;
      
      if (currentTime >= openTime && currentTime <= closeTime) {
        return 'Open';
      } else {
        return 'Closed';
      }
    }
    
    return 'Open';
  }

  // Action methods (called from popup buttons)
  getDirections(locationId: string) {
    const location = this.allParkingLocations.find(loc => loc.id === locationId);
    if (!location || !this.userLocation) {
      this.showToastMessage('Location not available for directions', 'error');
      return;
    }

    this.clearDirections();

    try {
      // Simple line routing (you can enhance this with proper routing service)
      const routePoints = [
        L.latLng(this.userLocation[0], this.userLocation[1]),
        L.latLng(location.lat, location.lng)
      ];

      this.routingControl = L.polyline(routePoints, {
        color: '#3b82f6',
        weight: 4,
        opacity: 0.8
      }).addTo(this.map);

      // Fit map to show the route
      const group = new L.FeatureGroup([this.userMarker!, this.routingControl]);
      this.map.fitBounds(group.getBounds().pad(0.1));

      this.showToastMessage(`Directions to ${location.name}`, 'success');
    } catch (error) {
      console.error('Directions error:', error);
      this.showToastMessage('Could not get directions', 'error');
    }
  }

  addToFavorites(location: ParkingLocation) {
    // Call API to add to favorites
    this.userService.addToFavorites(parseInt(location.id)).subscribe({
      next: () => {
        this.showToastMessage(`${location.name} added to favorites`, 'success');
      },
      error: (error) => {
        console.error('Error adding to favorites:', error);
        this.showToastMessage('Failed to add to favorites', 'error');
      }
    });
  }

  bookParking(locationId: string) {
    this.openParkingModal(locationId);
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

  hideToast() {
    this.showToast = false;
  }

  // Click outside handler
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.search-container')) {
      this.showSearchSuggestions = false;
      this.highlightedSuggestion = -1;
    }
  }

  // Real-time updates simulation
  private simulateRealTimeUpdates() {
    this.realTimeUpdateInterval = setInterval(() => {
      // Randomly update parking availability
      this.allParkingLocations.forEach(location => {
        if (Math.random() > 0.8) { // 20% chance of update
          const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
          location.availableSlots = Math.max(
            0, 
            Math.min(location.totalSlots, location.availableSlots + change)
          );
        }
      });
      
      this.applyFilters();
    }, 30000); // Update every 30 seconds
  }

  // Initialize real-time updates
  startRealTimeUpdates() {
    this.simulateRealTimeUpdates();
  }

  // Additional utility methods for enhanced functionality
  
  // Get the closest parking location
  getClosestLocation(): ParkingLocation | null {
    if (this.filteredParkingLocations.length === 0) return null;
    
    return this.filteredParkingLocations.reduce((closest, current) => 
      current.distance < closest.distance ? current : closest
    );
  }

  // Get cheapest parking location
  getCheapestLocation(): ParkingLocation | null {
    if (this.filteredParkingLocations.length === 0) return null;
    
    return this.filteredParkingLocations.reduce((cheapest, current) => 
      current.hourlyRate < cheapest.hourlyRate ? current : cheapest
    );
  }

  // Get highest rated location
  getHighestRatedLocation(): ParkingLocation | null {
    if (this.filteredParkingLocations.length === 0) return null;
    
    return this.filteredParkingLocations.reduce((highest, current) => 
      current.rating > highest.rating ? current : highest
    );
  }

  // Calculate estimated arrival time
  getEstimatedArrivalTime(location: ParkingLocation): string {
    if (!this.userLocation) return 'N/A';
    
    // Rough estimation: 30 km/h average speed in city
    const timeInHours = location.distance / 30;
    const timeInMinutes = Math.round(timeInHours * 60);
    
    if (timeInMinutes < 60) {
      return `${timeInMinutes} min`;
    } else {
      const hours = Math.floor(timeInMinutes / 60);
      const minutes = timeInMinutes % 60;
      return `${hours}h ${minutes}m`;
    }
  }

  // Check if location has specific amenity
  hasAmenity(location: ParkingLocation, amenity: string): boolean {
    return location.amenities.includes(amenity);
  }

  // Get locations with specific amenity
  getLocationsByAmenity(amenity: string): ParkingLocation[] {
    return this.filteredParkingLocations.filter(location => 
      location.amenities.includes(amenity)
    );
  }

  // Calculate total slots in filtered results
  getTotalSlotsCount(): number {
    return this.filteredParkingLocations.reduce((total, location) => 
      total + location.totalSlots, 0
    );
  }

  // Calculate total available slots in filtered results
  getTotalAvailableSlotsCount(): number {
    return this.filteredParkingLocations.reduce((total, location) => 
      total + location.availableSlots, 0
    );
  }

  // Get average rating of filtered locations
  getAverageRating(): number {
    if (this.filteredParkingLocations.length === 0) return 0;
    
    const totalRating = this.filteredParkingLocations.reduce((total, location) => 
      total + location.rating, 0
    );
    
    return Math.round((totalRating / this.filteredParkingLocations.length) * 10) / 10;
  }

  // Get average price of filtered locations
  getAveragePrice(): number {
    if (this.filteredParkingLocations.length === 0) return 0;
    
    const totalPrice = this.filteredParkingLocations.reduce((total, location) => 
      total + location.hourlyRate, 0
    );
    
    return Math.round(totalPrice / this.filteredParkingLocations.length);
  }

  // Advanced search with multiple criteria
  advancedSearch(criteria: {
    maxDistance?: number;
    maxPrice?: number;
    minRating?: number;
    requiredAmenities?: string[];
    availableOnly?: boolean;
  }) {
    let filtered = [...this.allParkingLocations];
    
    if (criteria.maxDistance) {
      filtered = filtered.filter(loc => loc.distance <= criteria.maxDistance!);
    }
    
    if (criteria.maxPrice) {
      filtered = filtered.filter(loc => loc.hourlyRate <= criteria.maxPrice!);
    }
    
    if (criteria.minRating) {
      filtered = filtered.filter(loc => loc.rating >= criteria.minRating!);
    }
    
    if (criteria.requiredAmenities && criteria.requiredAmenities.length > 0) {
      filtered = filtered.filter(loc => 
        criteria.requiredAmenities!.every(amenity => loc.amenities.includes(amenity))
      );
    }
    
    if (criteria.availableOnly) {
      filtered = filtered.filter(loc => loc.availableSlots > 0);
    }
    
    this.filteredParkingLocations = filtered;
    this.addParkingMarkers();
    this.showToastMessage(`Found ${filtered.length} locations matching criteria`, 'success');
  }

  // Export filtered results
  exportResults() {
    const data = this.filteredParkingLocations.map(location => ({
      name: location.name,
      address: location.address,
      available_slots: location.availableSlots,
      total_slots: location.totalSlots,
      hourly_rate: location.hourlyRate,
      rating: location.rating,
      distance_km: Math.round(location.distance * 10) / 10,
      amenities: location.amenities.join(', '),
      open_status: this.getOpenStatus(location)
    }));
    
    const csv = this.convertToCSV(data);
    this.downloadCSV(csv, 'parking-locations.csv');
    this.showToastMessage('Results exported successfully', 'success');
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvHeaders = headers.join(',');
    const csvRows = data.map(row => 
      headers.map(header => `"${row[header]}"`).join(',')
    );
    
    return [csvHeaders, ...csvRows].join('\n');
  }

  private downloadCSV(csv: string, filename: string) {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  // Share location functionality
  shareLocation(location: ParkingLocation) {
    if (navigator.share) {
      navigator.share({
        title: location.name,
        text: `Check out this parking location: ${location.name}`,
        url: `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}&zoom=16`
      }).then(() => {
        this.showToastMessage('Location shared successfully', 'success');
      }).catch((error) => {
        console.error('Error sharing:', error);
        this.fallbackShare(location);
      });
    } else {
      this.fallbackShare(location);
    }
  }

  private fallbackShare(location: ParkingLocation) {
    const url = `https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}&zoom=16`;
    navigator.clipboard.writeText(url).then(() => {
      this.showToastMessage('Location link copied to clipboard', 'success');
    }).catch(() => {
      this.showToastMessage('Could not share location', 'error');
    });
  }

  // Performance monitoring
  private trackPerformance(action: string, startTime: number) {
    const endTime = performance.now();
    const duration = endTime - startTime;
    console.log(`${action} took ${duration.toFixed(2)} milliseconds`);
  }

  // Error handling for map operations
  private handleMapError(error: any, operation: string) {
    console.error(`Map operation failed: ${operation}`, error);
    this.showToastMessage(`Map error: ${operation} failed`, 'error');
  }

  // Cleanup method
  private cleanup() {
    if (this.realTimeUpdateInterval) {
      clearInterval(this.realTimeUpdateInterval);
    }
    this.searchSubject.complete();
  }

  // Track methods for Angular change detection
  trackByLocationId(index: number, location: ParkingLocation): string {
    return location.id;
  }

  trackBySearchResult(index: number, result: SearchResult): string {
    return result.id;
  }
}
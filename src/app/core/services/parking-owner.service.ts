// services/parking.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// =================== PARKING LOCATION INTERFACES ===================
export interface ParkingLocation {
  id: number;
  name: string;
  address: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  openingTime?: string;
  closingTime?: string;
  operatingDays: string[];
  status: 'active' | 'inactive';
  totalSpaces: number;
  availableSpaces: number;
  occupiedSpaces: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateParkingLocationDto {
  name: string;
  address: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  openingTime?: string;
  closingTime?: string;
  operatingDays?: string[];
}

export interface UpdateParkingLocationDto {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  openingTime?: string;
  closingTime?: string;
  operatingDays?: string[];
  status?: string;
}

// =================== PARKING SPACE INTERFACES (Updated) ===================
export interface ParkingSpace {
  id: number;
  name: string;
  locationId: number;
  locationName: string;
  locationAddress: string;
  specificLocation?: string;
  type?: string;
  hourlyRate?: number;
  dailyRate?: number;
  amenities?: string[];
  imageUrls?: string[];
  status: 'available' | 'unavailable' | 'occupied';
  currentBooking?: {
    userName: string;
    endTime: Date;
    userId: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateParkingSpaceDto {
  name: string;
  locationId: number;
  specificLocation?: string;
  type?: string;
  hourlyRate?: number;
  dailyRate?: number;
  amenities?: string[];
  imageUrls?: string[];
  isAvailable?: boolean;
}

export interface UpdateParkingSpaceDto {
  name?: string;
  locationId?: number;
  specificLocation?: string;
  type?: string;
  hourlyRate?: number;
  dailyRate?: number;
  amenities?: string[];
  imageUrls?: string[];
  status?: string;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

// =================== PROFILE INTERFACES ===================
export interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessDescription?: string;
  totalSlots?: number;
  hourlyRate?: number;
  dailyRate?: number;
}

export interface ProfileData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  city?: string;
  address?: string;
  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessDescription?: string;
  totalSlots?: number;
  hourlyRate?: number;
  dailyRate?: number;
  profilePictureUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ProfilePictureResponse {
  message: string;
  data: {
    profilePictureUrl: string;
  };
}

export interface ApiBooking {
  id: number;
  user: { name: string; email: string; phone: string; };
  space: string;
  start: string; // API returns string dates
  end: string;
  price: number;
  status: string;
  vehicle: string;
  paymentStatus: string | null;
}

export interface DashboardStats {
  totalSlots: number;
  availableSlots: number;
  occupiedSlots: number;
  totalRevenue: number;
  todayRevenue: number;
  monthlyRevenue: number;
  totalBookings: number;
  activeBookings: number;
}

export interface RecentBooking {
  id: string;
  customer: string;
  vehicle: string;
  slot: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class ParkingOwnerService {
  private readonly apiUrl = `${environment.apiUrl}/api/parkingowner`;

  constructor(private http: HttpClient) {}

  // Get HTTP headers with authorization token
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  // =================== PARKING LOCATION METHODS ===================

  // GET /api/parkingowner/locations
  getParkingLocations(): Observable<ApiResponse<ParkingLocation[]>> {
    return this.http.get<ApiResponse<ParkingLocation[]>>(
      `${this.apiUrl}/locations`,
      { headers: this.getHeaders() }
    );
  }

  // GET /api/parkingowner/locations/{id}
  getParkingLocation(id: number): Observable<ApiResponse<ParkingLocation>> {
    return this.http.get<ApiResponse<ParkingLocation>>(
      `${this.apiUrl}/locations/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // POST /api/parkingowner/locations
  createParkingLocation(location: CreateParkingLocationDto): Observable<ApiResponse<ParkingLocation>> {
    return this.http.post<ApiResponse<ParkingLocation>>(
      `${this.apiUrl}/locations`,
      location,
      { headers: this.getHeaders() }
    );
  }

  // PUT /api/parkingowner/locations/{id}
  updateParkingLocation(id: number, location: UpdateParkingLocationDto): Observable<ApiResponse<ParkingLocation>> {
    return this.http.put<ApiResponse<ParkingLocation>>(
      `${this.apiUrl}/locations/${id}`,
      location,
      { headers: this.getHeaders() }
    );
  }

  // DELETE /api/parkingowner/locations/{id}
  deleteParkingLocation(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(
      `${this.apiUrl}/locations/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // PATCH /api/parkingowner/locations/{id}/status
  toggleParkingLocationStatus(id: number): Observable<ApiResponse<ParkingLocation>> {
    return this.http.patch<ApiResponse<ParkingLocation>>(
      `${this.apiUrl}/locations/${id}/status`,
      {},
      { headers: this.getHeaders() }
    );
  }

  // =================== PARKING SPACE METHODS ===================

  // GET /api/parkingowner/parking-spaces
  getParkingSpaces(): Observable<ApiResponse<ParkingSpace[]>> {
    return this.http.get<ApiResponse<ParkingSpace[]>>(
      `${this.apiUrl}/parking-spaces`,
      { headers: this.getHeaders() }
    );
  }

  // GET /api/parkingowner/locations/{locationId}/parking-spaces
  getParkingSpacesByLocation(locationId: number): Observable<ApiResponse<ParkingSpace[]>> {
    return this.http.get<ApiResponse<ParkingSpace[]>>(
      `${this.apiUrl}/locations/${locationId}/parking-spaces`,
      { headers: this.getHeaders() }
    );
  }

  // GET /api/parkingowner/parking-spaces/{id}
  getParkingSpace(id: number): Observable<ApiResponse<ParkingSpace>> {
    return this.http.get<ApiResponse<ParkingSpace>>(
      `${this.apiUrl}/parking-spaces/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // POST /api/parkingowner/parking-spaces
  createParkingSpace(space: CreateParkingSpaceDto): Observable<ApiResponse<ParkingSpace>> {
    return this.http.post<ApiResponse<ParkingSpace>>(
      `${this.apiUrl}/parking-spaces`,
      space,
      { headers: this.getHeaders() }
    );
  }

  // PUT /api/parkingowner/parking-spaces/{id}
  updateParkingSpace(id: number, space: UpdateParkingSpaceDto): Observable<ApiResponse<ParkingSpace>> {
    return this.http.put<ApiResponse<ParkingSpace>>(
      `${this.apiUrl}/parking-spaces/${id}`,
      space,
      { headers: this.getHeaders() }
    );
  }

  // DELETE /api/parkingowner/parking-spaces/{id}
  deleteParkingSpace(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(
      `${this.apiUrl}/parking-spaces/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // PATCH /api/parkingowner/parking-spaces/{id}/status
  toggleParkingSpaceStatus(id: number): Observable<ApiResponse<ParkingSpace>> {
    return this.http.patch<ApiResponse<ParkingSpace>>(
      `${this.apiUrl}/parking-spaces/${id}/status`,
      {},
      { headers: this.getHeaders() }
    );
  }

  // =================== PROFILE METHODS ===================

  // GET /api/parkingowner/profile
  getProfile(): Observable<ApiResponse<ProfileData>> {
    return this.http.get<ApiResponse<ProfileData>>(
      `${this.apiUrl}/profile`,
      { headers: this.getHeaders() }
    );
  }

  // PUT /api/parkingowner/profile
  updateProfile(updateProfileDto: UpdateProfileDto): Observable<ApiResponse<ProfileData>> {
    return this.http.put<ApiResponse<ProfileData>>(
      `${this.apiUrl}/profile`,
      updateProfileDto,
      { headers: this.getHeaders() }
    );
  }

  // POST /api/parkingowner/profile/picture
  uploadProfilePicture(file: File): Observable<ProfilePictureResponse> {
    debugger;
    const formData = new FormData();
    formData.append('profilePicture', file);
    
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.post<ProfilePictureResponse>(
      `${this.apiUrl}/profile/picture`,
      formData,
      { headers }
    );
  }

  // DELETE /api/parkingowner/profile/picture
  removeProfilePicture(): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(
      `${this.apiUrl}/profile/picture`,
      { headers: this.getHeaders() }
    );
  }

  // POST /api/parkingowner/profile/change-password
  changePassword(changePasswordDto: ChangePasswordDto): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(
      `${this.apiUrl}/profile/change-password`,
      changePasswordDto,
      { headers: this.getHeaders() }
    );
  }

  getBookings(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(
      `${this.apiUrl}/bookings`,
      { headers: this.getHeaders() }
    );
  }

  getDashboardStats(): Observable<ApiResponse<DashboardStats>> {
    return this.http.get<ApiResponse<DashboardStats>>(
      `${this.apiUrl}/dashboard/stats`,
      { headers: this.getHeaders() }
    );
  }
  
  getRecentBookings(): Observable<ApiResponse<RecentBooking[]>> {
    return this.http.get<ApiResponse<RecentBooking[]>>(
      `${this.apiUrl}/recent-bookings`,
      { headers: this.getHeaders() }
    );
  }
}
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

// =================== USER PROFILE INTERFACES ===================
export interface UpdateUserProfileDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
}

export interface UserProfileResponseDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  profilePictureUrl?: string;
  city?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface ProfilePictureResponse {
  message: string;
  data: {
    profilePictureUrl: string;
  };
}

// =================== PARKING LOCATION INTERFACES ===================
export interface ParkingLocationsResponseDto {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  description?: string;
  amenities?: string[];
  totalSpaces: number;
  availableSpaces: number;
  hourlyRate: number;
  dailyRate: number;
  rating: number;
  isActive: boolean;
  openTime?: string;
  closeTime?: string;
  isOpen24x7: boolean;
  images?: string[];
  createdAt: string;
  updatedAt: string;
  status?: string;
}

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

  export interface BookingRequest {
    locationId: number;  // Add this - required by backend
    parkingSpaceId: number;
    startTime: string;
    endTime: string;
    specialRequests?: string;  // Add this - from your DTO
    vehicleType: string;
    vehicleNumber: string;  // Rename from vehiclePlateNumber
    paymentMethod?: string;  // Add this - from your DTO
  }

  export interface BookingResponse {
    id: number;
    bookingNumber?: string;
    parkingSpaceId: number;
    userId: number;
    startTime: string;
    endTime: string;
    totalAmount: number;
    bookingStatus: string;        // ✅ corrected
    paymentStatus: string;
    vehicleType?: string;
    vehicleNumber?: string;       // ✅ corrected
    locationName?: string;
    locationAddress?: string;
    createdAt: string;
  }

  interface FavoriteLocationDto {
    id: number;
    locationId: number;
    locationName: string;
    address: string;
    timesBooked: number;
    totalSpent: number;
    latitude: number;
    longitude: number;
    addedAt: Date;
  }

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = 'https://localhost:7041/api'; // Replace with your actual API URL

  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = localStorage.getItem('token');
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return { headers };
  }

  constructor(private http: HttpClient) {}

  // =================== USER PROFILE METHODS ===================
  // GET /api/user/profile
  getProfile(): Observable<UserProfileResponseDto> {
    return this.http.get<UserProfileResponseDto>(`${this.apiUrl}/user/profile`, this.getAuthHeaders());
  }

  // PUT /api/user/profile
  updateProfile(updateProfileDto: UpdateUserProfileDto): Observable<UserProfileResponseDto> {
    return this.http.put<UserProfileResponseDto>(`${this.apiUrl}/user/profile`, updateProfileDto, this.getAuthHeaders());
  }

  // POST /api/user/profile/picture
  uploadProfilePicture(file: File): Observable<ProfilePictureResponse> {
    const formData = new FormData();
    formData.append('profilePicture', file);
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
    return this.http.post<ProfilePictureResponse>(`${this.apiUrl}/user/profile/picture`, formData, { headers });
  }

  // DELETE /api/user/profile/picture
  removeProfilePicture(): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/user/profile/picture`, this.getAuthHeaders());
  }

  // POST /api/user/profile/change-password
  changePassword(changePasswordDto: UserChangePasswordDto): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/user/profile/change-password`, changePasswordDto, this.getAuthHeaders());
  }

  // DELETE /api/user
  deleteAccount(): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/user`, this.getAuthHeaders());
  }

  // =================== PARKING LOCATION METHODS ===================
  // GET /api/user/parking-locations
  getAllParkingLocations(): Observable<ApiResponse<ParkingLocationsResponseDto[]>> {
    return this.http.get<ApiResponse<ParkingLocationsResponseDto[]>>(`${this.apiUrl}/user/parking-locations`, this.getAuthHeaders());
  }

  // GET /api/user/by-location/{locationId}
  getParkingSpacesByLocationId(locationId: number): Observable<ApiResponse<ParkingSpaceResponseDto[]>> {
    return this.http.get<ApiResponse<ParkingSpaceResponseDto[]>>(`${this.apiUrl}/user/by-location/${locationId}`, this.getAuthHeaders());
  }

  // GET /api/user/parking-locations/search?query={query}&lat={lat}&lng={lng}&radius={radius}
  searchParkingLocations(query?: string, lat?: number, lng?: number, radius?: number): Observable<ApiResponse<ParkingLocationsResponseDto[]>> {
    let params = new URLSearchParams();
    if (query) params.append('query', query);
    if (lat) params.append('lat', lat.toString());
    if (lng) params.append('lng', lng.toString());
    if (radius) params.append('radius', radius.toString());

    const url = `${this.apiUrl}/user/parking-locations/search${params.toString() ? '?' + params.toString() : ''}`;
    return this.http.get<ApiResponse<ParkingLocationsResponseDto[]>>(url, this.getAuthHeaders());
  }

  // GET /api/user/parking-locations/nearby?lat={lat}&lng={lng}&radius={radius}
  getNearbyParkingLocations(lat: number, lng: number, radius: number = 5): Observable<ApiResponse<ParkingLocationsResponseDto[]>> {
    return this.http.get<ApiResponse<ParkingLocationsResponseDto[]>>(
      `${this.apiUrl}/user/parking-locations/nearby?lat=${lat}&lng=${lng}&radius=${radius}`, 
      this.getAuthHeaders()
    );
  }

  // GET /api/user/parking-locations/{id}
  getParkingLocationById(id: number): Observable<ApiResponse<ParkingLocationsResponseDto>> {
    return this.http.get<ApiResponse<ParkingLocationsResponseDto>>(`${this.apiUrl}/user/parking-locations/${id}`, this.getAuthHeaders());
  }

  // POST /api/user/booking
  createBooking(bookingRequest: BookingRequest): Observable<ApiResponse<BookingResponse>> {
    return this.http.post<ApiResponse<BookingResponse>>(`${this.apiUrl}/user/bookings`, bookingRequest, this.getAuthHeaders());
  }

  // GET /api/user/bookings
  getUserBookings(): Observable<ApiResponse<BookingResponse[]>> {
    return this.http.get<ApiResponse<BookingResponse[]>>(`${this.apiUrl}/user/bookings`, this.getAuthHeaders());
  }

  // GET /api/user/bookings/{id}
  getBookingById(id: number): Observable<ApiResponse<BookingResponse>> {
    return this.http.get<ApiResponse<BookingResponse>>(`${this.apiUrl}/user/bookings/${id}`, this.getAuthHeaders());
  }

  cancelBooking(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/user/bookings/${id}`, this.getAuthHeaders());
  }  

 // Add these methods to your UserService
getUserFavoriteLocations(): Observable<ApiResponse<FavoriteLocationDto[]>> {
  return this.http.get<ApiResponse<FavoriteLocationDto[]>>(`${this.apiUrl}/user/favorites`, this.getAuthHeaders());
}

addToFavorites(locationId: number): Observable<ApiResponse<any>> {
  return this.http.post<ApiResponse<any>>(`${this.apiUrl}/user/favorites`, { locationId }, this.getAuthHeaders());
}

removeFromFavorites(locationId: number): Observable<ApiResponse<any>> {
  return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/user/favorites/${locationId}`, this.getAuthHeaders());
}

isLocationFavorite(locationId: number): Observable<ApiResponse<{locationId: number, isFavorite: boolean}>> {
  return this.http.get<ApiResponse<{locationId: number, isFavorite: boolean}>>(`${this.apiUrl}/user/favorites/${locationId}/check`, this.getAuthHeaders());
}
}
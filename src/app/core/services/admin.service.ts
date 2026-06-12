import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

// =================== UPDATED PROFILE INTERFACES ===================
export interface UpdateAdminProfileDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  city?: string;
  address?: string;
}

export interface AdminProfileResponseDto {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  profilePictureUrl?: string;
  city?: string;
  address?: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminChangePasswordDto {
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

@Injectable({
  providedIn: 'root'
})
export class AdminService {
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

  // =================== UPDATED PROFILE METHODS ===================
// GET /api/admin/profile
getProfile(): Observable<ApiResponse<AdminProfileResponseDto>> {
  return this.http.get<ApiResponse<AdminProfileResponseDto>>(`${this.apiUrl}/admin/profile`, this.getAuthHeaders());
}

// PUT /api/admin/profile
updateProfile(updateProfileDto: UpdateAdminProfileDto): Observable<ApiResponse<AdminProfileResponseDto>> {
  return this.http.put<ApiResponse<AdminProfileResponseDto>>(`${this.apiUrl}/admin/profile`, updateProfileDto, this.getAuthHeaders());
}

// POST /api/admin/profile/picture
uploadProfilePicture(file: File): Observable<ProfilePictureResponse> {
  const formData = new FormData();
  formData.append('profilePicture', file);
  const token = localStorage.getItem('token');
  const headers = new HttpHeaders({ 'Authorization': `Bearer ${token}` });
  return this.http.post<ProfilePictureResponse>(`${this.apiUrl}/admin/profile/picture`, formData, { headers });
}

// DELETE /api/admin/profile/picture
removeProfilePicture(): Observable<ApiResponse<any>> {
  return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/admin/profile/picture`, this.getAuthHeaders());
}

// POST /api/admin/profile/change-password
changePassword(changePasswordDto: AdminChangePasswordDto): Observable<ApiResponse<any>> {
  return this.http.post<ApiResponse<any>>(`${this.apiUrl}/admin/profile/change-password`, changePasswordDto, this.getAuthHeaders());
}

  // Get all parking owners
  getAllParkingOwners(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/parking-owners`, this.getAuthHeaders());
  }

  // Get parking owner by ID
  getParkingOwnerById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/parking-owners/${id}`, this.getAuthHeaders());
  }

  // Create parking owner
  createParkingOwner(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/parking-owners`, data, this.getAuthHeaders());
  }

  // Update parking owner
  updateParkingOwner(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/parking-owners/${id}`, data, this.getAuthHeaders());
  }

  // Delete parking owner
  deleteParkingOwner(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/parking-owners/${id}`, this.getAuthHeaders());
  }

  // Update parking owner status
  updateParkingOwnerStatus(id: number, status: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/admin/parking-owners/${id}/status`, { status }, this.getAuthHeaders());
  }

  // Get parking owner statistics
  getParkingOwnerStatistics(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/parking-owners/statistics`, this.getAuthHeaders());
  }
  
  getAllUsers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/users`, this.getAuthHeaders());
  }
  
  getUserById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/users/${id}`, this.getAuthHeaders());
  }
  
  createUser(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/users`, data, this.getAuthHeaders());
  }
  
  updateUser(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/users/${id}`, data, this.getAuthHeaders());
  }
  
  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/users/${id}`, this.getAuthHeaders());
  }
  
  updateUserStatus(id: number, status: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/admin/users/${id}/status`, { status }, this.getAuthHeaders());
  }
  
  getUserStatistics(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/users/statistics`, this.getAuthHeaders());
  }

   getTotalBookings(): Observable<ApiResponse<number>> {
    return this.http.get<ApiResponse<number>>(`${this.apiUrl}/admin/dashboard/total-bookings`, this.getAuthHeaders());
  }

  getTotalRevenue(): Observable<ApiResponse<string>> {
    return this.http.get<ApiResponse<string>>(`${this.apiUrl}/admin/dashboard/total-revenue`, this.getAuthHeaders());
  }

  getUserRegistrationChart(months: number = 6): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/admin/dashboard/user-registration-chart?months=${months}`, this.getAuthHeaders());
  }

  getRevenueChart(months: number = 6): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/admin/dashboard/revenue-chart?months=${months}`, this.getAuthHeaders());
  }

  getBookingStatusChart(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/admin/dashboard/booking-status-chart`, this.getAuthHeaders());
  }

  getParkingUtilizationChart(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/admin/dashboard/parking-utilization-chart`, this.getAuthHeaders());
  }
}
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: any;
  token: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: any;
  token: string;
  refreshToken: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  role: string;
  name?: string;
  createdAt?: string;
}

export interface ParkingOwner {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  businessAddress: string;
  businessDescription: string;
  totalSlots: number;
  hourlyRate: number;
  dailyRate: number;
  role: string;
  createdAt?: string;
}

// UPDATED: Unified Registration Interface
export interface UnifiedRegistration {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: string; // 'admin', 'parkingowner', 'user'
  
  // Common fields
  city?: string;
  address?: string;
  
  // Parking Owner specific fields
  businessName?: string;
  businessType?: string;
  businessAddress?: string;
  businessDescription?: string;
  totalSlots?: number;
  hourlyRate?: number;
  dailyRate?: number;
  
  // Agreement fields
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

// LEGACY: Keep for backward compatibility
export interface ParkingOwnerRegistration {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  businessType: string;
  businessAddress: string;
  businessDescription: string;
  totalSlots: number;
  hourlyRate: number;
  dailyRate: number;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export interface UserRegistration {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  city: string;
  address: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  success: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://localhost:7041/api/auth'; // Replace with your actual API URL
  private currentUserSubject = new BehaviorSubject<any>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private httpOptions = {
    headers: new HttpHeaders({
      'Content-Type': 'application/json'
    })
  };

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Load user from localStorage on service initialization
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      this.currentUserSubject.next(JSON.parse(storedUser));
    }
  }

  // =================== UNIFIED METHODS ===================

  // UPDATED: Unified registration method
  register(registrationData: UnifiedRegistration): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, registrationData, this.httpOptions);
  }

  // UPDATED: Unified login method
  login(loginData: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, loginData, this.httpOptions);
  }

  // UPDATED: Unified demo data method
  getDemoData(userType: 'parking-owner' | 'user' | 'admin'): Observable<UnifiedRegistration> {
    return this.http.get<UnifiedRegistration>(`${this.apiUrl}/demo-data/${userType}`);
  }
  
  forgotPassword(email: string): Observable<ForgotPasswordResponse> {
    return this.http.post<ForgotPasswordResponse>(`${this.apiUrl}/forgot-password`, { email }, this.httpOptions);
  }

  // =================== LEGACY METHODS (for backward compatibility) ===================

  // Register Parking Owner - UPDATED to use unified system
  registerParkingOwner(registrationData: ParkingOwnerRegistration): Observable<AuthResponse> {
    const unifiedData: UnifiedRegistration = {
      ...registrationData,
      role: 'ParkingOwner'
    };
    return this.register(unifiedData);
  }

  // Register User - UPDATED to use unified system
  registerUser(registrationData: UserRegistration): Observable<AuthResponse> {
    const unifiedData: UnifiedRegistration = {
      ...registrationData,
      role: 'user'
    };
    return this.register(unifiedData);
  }

  // Get Demo Data for Parking Owner - UPDATED to use unified system
  getParkingOwnerDemoData(): Observable<UnifiedRegistration> {
    return this.getDemoData('parking-owner');
  }

  // Get Demo Data for User - UPDATED to use unified system
  getUserDemoData(): Observable<UnifiedRegistration> {
    return this.getDemoData('user');
  }

  // =================== AUTHENTICATION HANDLING ===================

  // UPDATED: Handle successful authentication
  handleAuthSuccess(authResponse: AuthResponse | LoginResponse): void {
    const user = authResponse.user;
    
    // Ensure role is properly set
    if (!user.role) {
      user.role = 'user'; // Default role
    }
    
    // Store user and token in localStorage
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('token', authResponse.token);
    localStorage.setItem('refreshToken', authResponse.refreshToken);

    // Update current user subject
    this.currentUserSubject.next(user);
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  }

  // Get current user
  getCurrentUser(): any {
    return this.currentUserSubject.value;
  }

  // Get token
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  // Logout
  logout(): void {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  // =================== ROLE CHECKING METHODS ===================

  // Get user role
  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user ? user.role : null;
  }

  // UPDATED: Check if user is admin
  isAdmin(): boolean {
    return this.getUserRole() === 'Admin';
  }

  // UPDATED: Check if user is parking owner
  isParkingOwner(): boolean {
    return this.getUserRole() === 'ParkingOwner';
  }

  // Check if user is regular user
  isRegularUser(): boolean {
    return this.getUserRole() === 'user';
  }

  // LEGACY: Keep for backward compatibility
  isUser(): boolean {
    return this.isRegularUser();
  }

  // =================== UTILITY METHODS ===================

  // Get user's full name
  getUserFullName(): string {
    const user = this.getCurrentUser();
    if (user) {
      return `${user.firstName} ${user.lastName}`;
    }
    return '';
  }

  // Get user's email
  getUserEmail(): string {
    const user = this.getCurrentUser();
    return user ? user.email : '';
  }

  // Check if current user has specific role
  hasRole(role: string): boolean {
    return this.getUserRole() === role;
  }

  // Get user's business info (for parking owners)
  getBusinessInfo(): any {
    const user = this.getCurrentUser();
    if (user && this.isParkingOwner()) {
      return {
        businessName: user.businessName,
        businessType: user.businessType,
        businessAddress: user.businessAddress,
        businessDescription: user.businessDescription,
        totalSlots: user.totalSlots,
        hourlyRate: user.hourlyRate,
        dailyRate: user.dailyRate
      };
    }
    return null;
  }

  // Route user to appropriate dashboard based on role
  redirectToDashboard(): void {
    debugger
    const role = this.getUserRole();
    switch (role) {
      case 'Admin':
        this.router.navigate(['/admin/dashboard']);
        break;
      case 'ParkingOwner':
        this.router.navigate(['/parking-owner/dashboard']);
        break;
      case 'user':
        this.router.navigate(['/user/dashboard']);
        break;
      default:
        this.router.navigate(['/login']);
    }
  }
}
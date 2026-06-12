// services/maps.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ParkingLocation {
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
  distance?: number;
  images: string[];
}

@Injectable({
  providedIn: 'root'
})
export class MapsService {
  private currentLocationSubject = new BehaviorSubject<google.maps.LatLngLiteral | null>(null);
  public currentLocation$ = this.currentLocationSubject.asObservable();

  private nearbyParkingSubject = new BehaviorSubject<ParkingLocation[]>([]);
  public nearbyParking$ = this.nearbyParkingSubject.asObservable();

  constructor() {}

  // Get user's current location
  getCurrentLocation(): Promise<google.maps.LatLngLiteral> {
    return new Promise((resolve, reject) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            this.currentLocationSubject.next(location);
            resolve(location);
          },
          (error) => reject(error),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
        );
      } else {
        reject('Geolocation not supported');
      }
    });
  }

  // Search for parking locations
  searchParkingLocations(
    location: google.maps.LatLngLiteral, 
    radius: number = 5000,
    searchQuery?: string
  ): Observable<ParkingLocation[]> {
    // This would call your backend API
    // For demo, returning mock data
    const mockLocations: ParkingLocation[] = [
      {
        id: '1',
        name: 'Downtown Parking Complex',
        address: '123 Business District, Mumbai',
        lat: location.lat + 0.001,
        lng: location.lng + 0.001,
        availableSlots: 25,
        totalSlots: 50,
        hourlyRate: 50,
        dailyRate: 400,
        amenities: ['covered', 'security', 'ev_charging'],
        rating: 4.5,
        images: ['parking1.jpg', 'parking2.jpg']
      },
      {
        id: '2',
        name: 'Mall Parking Zone',
        address: '456 Shopping Center, Mumbai',
        lat: location.lat - 0.002,
        lng: location.lng + 0.003,
        availableSlots: 15,
        totalSlots: 30,
        hourlyRate: 60,
        dailyRate: 480,
        amenities: ['covered', 'security'],
        rating: 4.2,
        images: ['mall1.jpg', 'mall2.jpg']
      }
    ];

    // Calculate distances
    mockLocations.forEach(loc => {
      loc.distance = this.calculateDistance(location, { lat: loc.lat, lng: loc.lng });
    });

    this.nearbyParkingSubject.next(mockLocations);
    return this.nearbyParking$;
  }

  // Calculate distance between two points
  private calculateDistance(
    point1: google.maps.LatLngLiteral, 
    point2: google.maps.LatLngLiteral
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
}
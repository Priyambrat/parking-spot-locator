// // services/booking.service.ts
// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Observable, BehaviorSubject } from 'rxjs';
// import { environment } from '../../../environments/environment';

// export interface BookingDetails {
//   locationId: string;
//   slotType: 'standard' | 'premium' | 'handicap' | 'ev';
//   startDateTime: Date;
//   endDateTime: Date;
//   vehicleNumber: string;
//   vehicleType: 'car' | 'motorcycle' | 'suv';
//   duration: number; // in hours
//   totalAmount: number;
//   userDetails: {
//     name: string;
//     email: string;
//     phone: string;
//   };
// }

// export interface BookingConfirmation {
//   bookingId: string;
//   qrCode: string;
//   instructions: string[];
//   contactInfo: {
//     phone: string;
//     email: string;
//   };
// }

// @Injectable({
//   providedIn: 'root'
// })
// export class BookingService {
//   private apiUrl = environment.apiBaseUrl;
  
//   private currentBookingSubject = new BehaviorSubject<BookingDetails | null>(null);
//   public currentBooking$ = this.currentBookingSubject.asObservable();

//   constructor(private http: HttpClient) {}

//   // Create booking
//   createBooking(bookingDetails: BookingDetails): Observable<BookingConfirmation> {
//     return this.http.post<BookingConfirmation>(`${this.apiUrl}/bookings`, bookingDetails);
//   }

//   // Check slot availability
//   checkAvailability(
//     locationId: string, 
//     startDateTime: Date, 
//     endDateTime: Date,
//     slotType: string
//   ): Observable<{ available: boolean; availableSlots: number }> {
//     const params = {
//       locationId,
//       startDateTime: startDateTime.toISOString(),
//       endDateTime: endDateTime.toISOString(),
//       slotType
//     };
//     return this.http.get<{ available: boolean; availableSlots: number }>(
//       `${this.apiUrl}/bookings/availability`, { params }
//     );
//   }

//   // Calculate pricing
//   calculatePricing(
//     locationId: string,
//     slotType: string,
//     duration: number,
//     startDateTime: Date
//   ): Observable<{ baseAmount: number; taxes: number; totalAmount: number; breakdown: any[] }> {
//     const params = {
//       locationId,
//       slotType,
//       duration: duration.toString(),
//       startDateTime: startDateTime.toISOString()
//     };
//     return this.http.get<any>(`${this.apiUrl}/bookings/pricing`, { params });
//   }

//   // Get user's booking history
//   getUserBookings(userId: string): Observable<BookingDetails[]> {
//     return this.http.get<BookingDetails[]>(`${this.apiUrl}/users/${userId}/bookings`);
//   }

//   // Cancel booking
//   cancelBooking(bookingId: string): Observable<{ success: boolean; refundAmount: number }> {
//     return this.http.post<any>(`${this.apiUrl}/bookings/${bookingId}/cancel`, {});
//   }

//   // Extend booking
//   extendBooking(
//     bookingId: string, 
//     newEndTime: Date
//   ): Observable<{ success: boolean; additionalAmount: number }> {
//     return this.http.post<any>(`${this.apiUrl}/bookings/${bookingId}/extend`, {
//       newEndTime: newEndTime.toISOString()
//     });
//   }
// }
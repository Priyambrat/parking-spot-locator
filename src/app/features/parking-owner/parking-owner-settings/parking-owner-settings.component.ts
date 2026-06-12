import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { ParkingOwnerService, UpdateProfileDto, ChangePasswordDto, ProfileData } from '../../../core/services/parking-owner.service';

interface ActiveSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

interface PaymentMethod {
  id: string;
  type: string;
  last4: string;
  expiry: string;
  isDefault: boolean;
}

interface BillingHistory {
  id: string;
  date: string;
  description: string;
  amount: number;
}

interface CurrentPlan {
  name: string;
  price: number;
  description: string;
  features: string[];
}

@Component({
  selector: 'app-parking-owner-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './parking-owner-settings.component.html',
  styleUrls: ['./parking-owner-settings.component.css']
})
export class ParkingOwnerSettingsComponent implements OnInit {
  // Active section
  activeSection = 'profile';

  // Forms
  profileForm!: FormGroup;
  passwordForm!: FormGroup;

  // Profile
  profileImageUrl: string | null = null;
  hasUnsavedChanges = false;
  isLoading = false;
  isSaving = false;

  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  constructor(
    private fb: FormBuilder,
    private parkingOwnerService: ParkingOwnerService
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    this.initializeForms();
    this.loadUserProfile();
    this.trackFormChanges();
  }

  private initializeForms() {
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      phone: ['', [Validators.maxLength(15)]],
      city: ['', [Validators.maxLength(100)]],
      address: ['', [Validators.maxLength(500)]],
      businessName: ['', [Validators.maxLength(200)]],
      businessType: ['', [Validators.maxLength(100)]],
      businessAddress: ['', [Validators.maxLength(500)]],
      businessDescription: ['', [Validators.maxLength(1000)]],
      totalSlots: [0, [Validators.min(0)]],
      hourlyRate: [0, [Validators.min(0)]],
      dailyRate: [0, [Validators.min(0)]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  private async loadUserProfile() {
    try {
      this.isLoading = true;
      const response = await this.parkingOwnerService.getProfile().toPromise();
      if (response && response.data) {
        this.populateProfileForm(response.data);
        this.profileImageUrl = response.data.profilePictureUrl || null;
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      this.showToastMessage('Failed to load profile data', 'error');
    } finally {
      this.isLoading = false;
    }
  }

  private populateProfileForm(profileData: any) {
    this.profileForm.patchValue({
      firstName: profileData.firstName || '',
      lastName: profileData.lastName || '',
      email: profileData.email || '',
      phone: profileData.phone || '',
      city: profileData.city || '',
      address: profileData.address || '',
      businessName: profileData.businessName || '',
      businessType: profileData.businessType || '',
      businessAddress: profileData.businessAddress || '',
      businessDescription: profileData.businessDescription || '',
      totalSlots: profileData.totalSlots || 0,
      hourlyRate: profileData.hourlyRate || 0,
      dailyRate: profileData.dailyRate || 0
    });
    this.hasUnsavedChanges = false;
  }

  private trackFormChanges() {
    this.profileForm.valueChanges.subscribe(() => {
      this.hasUnsavedChanges = true;
    });
  }

  setActiveSection(section: string): void {
    this.activeSection = section;
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getFullName(): string {
    const firstName = this.profileForm.get('firstName')?.value || '';
    const lastName = this.profileForm.get('lastName')?.value || '';
    return `${firstName} ${lastName}`.trim() || 'User';
  }

  async onProfileImageChange(event: Event): Promise<void> {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      const file = target.files[0];
      if (!file.type.startsWith('image/')) {
        this.showToastMessage('Please select a valid image file', 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.showToastMessage('Image size should be less than 5MB', 'error');
        return;
      }
      try {
        this.isLoading = true;
        const response = await this.parkingOwnerService.uploadProfilePicture(file).toPromise();
        if (response && response.data) {
          this.profileImageUrl = response.data.profilePictureUrl;
          this.showToastMessage('Profile picture uploaded successfully', 'success');
        }
      } catch (error: any) {
        console.error('Error uploading profile picture:', error);
        const errorMessage = error.error?.message || 'Failed to upload profile picture';
        this.showToastMessage(errorMessage, 'error');
      } finally {
        this.isLoading = false;
        target.value = '';
      }
    }
  }

  async removeProfileImage(): Promise<void> {
    try {
      this.isLoading = true;
      await this.parkingOwnerService.removeProfilePicture().toPromise();
      this.profileImageUrl = null;
      this.showToastMessage('Profile picture removed successfully', 'success');
    } catch (error: any) {
      console.error('Error removing profile picture:', error);
      const errorMessage = error.error?.message || 'Failed to remove profile picture';
      this.showToastMessage(errorMessage, 'error');
    } finally {
      this.isLoading = false;
    }
  }

  async changePassword(): Promise<void> {
    if (this.passwordForm.valid) {
      try {
        this.isLoading = true;
        const passwordData = {
          currentPassword: this.passwordForm.get('currentPassword')?.value,
          newPassword: this.passwordForm.get('newPassword')?.value,
          confirmPassword: this.passwordForm.get('confirmPassword')?.value
        };
        await this.parkingOwnerService.changePassword(passwordData).toPromise();
        this.passwordForm.reset();
        this.showToastMessage('Password changed successfully', 'success');
      } catch (error: any) {
        console.error('Error changing password:', error);
        const errorMessage = error.error?.message || 'Failed to change password';
        this.showToastMessage(errorMessage, 'error');
      } finally {
        this.isLoading = false;
      }
    } else {
      this.showToastMessage('Please fill in all fields correctly', 'error');
    }
  }

  async saveAllSettings(): Promise<void> {
    const profileValid = this.profileForm.valid;
    if (!profileValid) {
      this.showToastMessage('Please fix the errors in the form', 'error');
      return;
    }
    try {
      this.isSaving = true;
      if (profileValid && this.hasUnsavedChanges) {
        const profileData = this.profileForm.value;
        const updateProfileDto = {
          firstName: profileData.firstName,
          lastName: profileData.lastName,
          email: profileData.email,
          phone: profileData.phone,
          city: profileData.city,
          address: profileData.address,
          businessName: profileData.businessName,
          businessType: profileData.businessType,
          businessAddress: profileData.businessAddress,
          businessDescription: profileData.businessDescription,
          totalSlots: profileData.totalSlots,
          hourlyRate: profileData.hourlyRate,
          dailyRate: profileData.dailyRate
        };
        await this.parkingOwnerService.updateProfile(updateProfileDto).toPromise();
        this.hasUnsavedChanges = false;
        this.showToastMessage('Profile updated successfully', 'success');
      }
    } catch (error: any) {
      console.error('Error saving settings:', error);
      const errorMessage = error.error?.message || 'Failed to save settings';
      this.showToastMessage(errorMessage, 'error');
    } finally {
      this.isSaving = false;
    }
  }

  // Toast notifications
  showToastMessage(message: string, type: 'success' | 'error' | 'warning'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    // Auto hide after 3 seconds
    setTimeout(() => {
      this.hideToast();
    }, 3000);
  }

  hideToast(): void {
    this.showToast = false;
  }

  // Data export/import
  exportSettings(): void {
    const settings = {
      profile: this.profileForm.value,
      // facility: this.facilityForm.value, // Removed
      // pricing: this.pricingConfig, // Removed
      // features: this.selectedFeatures, // Removed
      // notifications: this.notificationSettings // Removed
    };
    
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = 'parking-settings.json';
    link.click();
    
    URL.revokeObjectURL(url);
    this.showToastMessage('Settings exported successfully', 'success');
  }

  importSettings(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      const file = target.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const settings = JSON.parse(e.target?.result as string);
          
          // Apply imported settings
          if (settings.profile) {
            this.profileForm.patchValue(settings.profile);
          }
          // if (settings.facility) { // Removed
          //   this.facilityForm.patchValue(settings.facility); // Removed
          // }
          // if (settings.pricing) { // Removed
          //   this.pricingConfig = settings.pricing; // Removed
          // }
          // if (settings.features) { // Removed
          //   this.selectedFeatures = settings.features; // Removed
          // }
          // if (settings.notifications) { // Removed
          //   this.notificationSettings = settings.notifications; // Removed
          // }
          
          this.hasUnsavedChanges = true;
          this.showToastMessage('Settings imported successfully', 'success');
        } catch (error) {
          this.showToastMessage('Invalid settings file format', 'error');
        }
      };
      reader.readAsText(file);
    }
  }

  // Reset settings
  resetToDefaults(): void {
    if (confirm('Are you sure you want to reset all settings to defaults? This action cannot be undone.')) {
      this.initializeForms();
      // this.selectedFeatures = ['covered', 'security', 'lighting']; // Removed
      // this.pricingConfig = this.pricingConfig.map(config => ({ // Removed
      //   ...config, // Removed
      //   enabled: config.slotType !== 'ev', // Removed
      //   hourlyRate: config.slotType === 'standard' ? 50 : config.slotType === 'premium' ? 75 : 40, // Removed
      //   allowAdvanceBooking: true, // Removed
      //   allowCancellation: true, // Removed
      //   cancellationFee: 10 // Removed
      // }));
      
      this.hasUnsavedChanges = true;
      this.showToastMessage('Settings reset to defaults', 'success');
    }
  }

  // Validation helpers
  isFieldInvalid(form: FormGroup, fieldName: string): boolean {
    const field = form.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(form: FormGroup, fieldName: string): string {
    const field = form.get(fieldName);
    if (field && field.errors && field.touched) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['email']) return 'Invalid email format';
      if (field.errors['minlength']) return `Minimum ${field.errors['minlength'].requiredLength} characters required`;
      if (field.errors['min']) return `Minimum value is ${field.errors['min'].min}`;
      if (field.errors['passwordMismatch']) return 'Passwords do not match';
    }
    return '';
  }
}
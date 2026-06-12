import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AdminService, AdminProfileResponseDto, UpdateAdminProfileDto, AdminChangePasswordDto } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  // Navigation
  activeSection: 'profile' | 'security' = 'profile';
  setActiveSection(section: 'profile' | 'security') { this.activeSection = section; }

  // Profile
  profileForm!: FormGroup;
  profileImageUrl: string | null = null;
  isLoading = false;
  isSaving = false;
  hasUnsavedChanges = false;
  currentProfile: AdminProfileResponseDto | null = null;

  // Security
  passwordForm!: FormGroup;

  // Toast
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' = 'success';

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService
  ) {}

  ngOnInit() {
    this.initializeForms();
    this.trackFormChanges();
    this.loadProfile();
  }

  initializeForms() {
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      phone: ['', [Validators.maxLength(15)]],
      city: ['', [Validators.maxLength(100)]],
      address: ['', [Validators.maxLength(500)]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    return null;
  }

  trackFormChanges() {
    this.profileForm.valueChanges.subscribe(() => {
      this.hasUnsavedChanges = true;
    });
  }

  loadProfile(): void {
    this.isLoading = true;
    this.adminService.getProfile().subscribe({
      next: (response) => {
        this.currentProfile = response.data;
        this.profileImageUrl = response.data.profilePictureUrl || null;
        
        // Populate form with profile data
        this.profileForm.patchValue({
          firstName: response.data.firstName,
          lastName: response.data.lastName,
          email: response.data.email,
          phone: response.data.phone,
          city: response.data.city,
          address: response.data.address
        });
        
        this.hasUnsavedChanges = false;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading profile:', error);
        this.showToastMessage('Error loading profile data', 'error');
        this.isLoading = false;
      }
    });
  }

  getInitials(name: string): string {
    if (!name) return 'A';
    return name.split(' ').map(word => word.charAt(0)).join('').toUpperCase().slice(0, 2);
  }

  getFullName(): string {
    if (this.currentProfile) {
      return this.currentProfile.fullName;
    }
    const firstName = this.profileForm.get('firstName')?.value || '';
    const lastName = this.profileForm.get('lastName')?.value || '';
    return `${firstName} ${lastName}`.trim() || 'Admin';
  }

  onProfileImageChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      const file = target.files[0];
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        this.showToastMessage('File size must be less than 5MB', 'error');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.showToastMessage('Please select a valid image file', 'error');
        return;
      }

      this.isLoading = true;
      this.adminService.uploadProfilePicture(file).subscribe({
        next: (response) => {
          this.profileImageUrl = response.data.profilePictureUrl;
          this.showToastMessage('Profile picture updated successfully', 'success');
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error uploading profile picture:', error);
          this.showToastMessage('Error uploading profile picture', 'error');
          this.isLoading = false;
        }
      });
    }
  }

  removeProfileImage(): void {
    if (!this.profileImageUrl) return;

    this.isLoading = true;
    this.adminService.removeProfilePicture().subscribe({
      next: (response) => {
        this.profileImageUrl = null;
        this.showToastMessage('Profile picture removed successfully', 'success');
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error removing profile picture:', error);
        this.showToastMessage('Error removing profile picture', 'error');
        this.isLoading = false;
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.valid) {
      this.isLoading = true;
      
      const changePasswordDto: AdminChangePasswordDto = {
        currentPassword: this.passwordForm.get('currentPassword')?.value,
        newPassword: this.passwordForm.get('newPassword')?.value,
        confirmPassword: this.passwordForm.get('confirmPassword')?.value
      };

      this.adminService.changePassword(changePasswordDto).subscribe({
        next: (response) => {
          this.passwordForm.reset();
          this.showToastMessage('Password changed successfully', 'success');
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error changing password:', error);
          const errorMessage = error.error?.message || 'Error changing password';
          this.showToastMessage(errorMessage, 'error');
          this.isLoading = false;
        }
      });
    } else {
      this.showToastMessage('Please fill in all fields correctly', 'error');
    }
  }

  saveAllSettings(): void {
    if (!this.profileForm.valid) {
      this.showToastMessage('Please fill in all required fields correctly', 'error');
      return;
    }

    this.isSaving = true;
    
    const updateDto: UpdateAdminProfileDto = {
      firstName: this.profileForm.get('firstName')?.value,
      lastName: this.profileForm.get('lastName')?.value,
      email: this.profileForm.get('email')?.value,
      phone: this.profileForm.get('phone')?.value,
      city: this.profileForm.get('city')?.value,
      address: this.profileForm.get('address')?.value
    };

    this.adminService.updateProfile(updateDto).subscribe({
      next: (response) => {
        this.currentProfile = response.data;
        this.hasUnsavedChanges = false;
        this.showToastMessage('Profile updated successfully', 'success');
        this.isSaving = false;
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        const errorMessage = error.error?.message || 'Error updating profile';
        this.showToastMessage(errorMessage, 'error');
        this.isSaving = false;
      }
    });
  }

  showToastMessage(message: string, type: 'success' | 'error' | 'warning'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    setTimeout(() => this.showToast = false, 3500);
  }

  hideToast(): void {
    this.showToast = false;
  }
}
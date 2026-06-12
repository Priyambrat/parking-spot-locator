import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-parking-owners',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './parking-owners.component.html',
  styleUrls: ['./parking-owners.component.css']
})
export class ParkingOwnersComponent implements OnInit {
  parkingOwners: any[] = [];
  loading = false;
  globalFilter: string = '';
  filteredOwners: any[] = [];
  pagedOwners: any[] = [];
  rows = 10; // Number of rows per page
  first = 0;
  currentPage = 0;

  // Edit Dialog
  editDialogVisible = false;
  editForm!: FormGroup;
  selectedOwner: any = null;
  editLoading = false;

  // Toast message
  toastMessage: any = null;

  // Math reference for template
  Math = Math;

  // Dropdown options
  businessTypes = [
    { label: 'Individual Owner', value: 'individual' },
    { label: 'Parking Company', value: 'company' },
    { label: 'Shopping Mall', value: 'mall' },
    { label: 'Office Building', value: 'office' },
    { label: 'Residential Complex', value: 'residential' },
    { label: 'Other', value: 'other' }
  ];

  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Pending', value: 'pending' },
    { label: 'Inactive', value: 'inactive' }
  ];

  constructor(
    private adminService: AdminService,
    private fb: FormBuilder
  ) {
    this.initializeEditForm();
  }

  ngOnInit() {
    this.loadParkingOwners();
  }

  initializeEditForm() {
    this.editForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      businessName: ['', [Validators.required, Validators.minLength(3)]],
      businessType: ['', [Validators.required]],
      businessAddress: ['', [Validators.required, Validators.minLength(10)]],
      businessDescription: ['', [Validators.required, Validators.minLength(20)]],
      totalSlots: [1, [Validators.required, Validators.min(1)]],
      hourlyRate: [0, [Validators.required, Validators.min(0)]],
      dailyRate: [0, [Validators.required, Validators.min(0)]],
      status: ['active', [Validators.required]]
    });
  }

  loadParkingOwners() {
    this.loading = true;
    this.adminService.getAllParkingOwners().subscribe({
      next: (response) => {
        this.parkingOwners = response.data;
        this.applyFilterAndPaging();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading parking owners:', error);
        this.loading = false;
        this.showToast('error', 'Error', 'Failed to load parking owners');
      }
    });
  }

  onFilterChange() {
    this.first = 0;
    this.currentPage = 0;
    this.applyFilterAndPaging();
  }

  goToPage(page: number) {
    this.currentPage = page;
    this.first = page * this.rows;
    this.applyFilterAndPaging();
  }

  clearFilter() {
    this.globalFilter = '';
    this.onFilterChange();
  }

  applyFilterAndPaging() {
    // Apply search filter
    if (this.globalFilter && this.globalFilter.trim() !== '') {
      const filter = this.globalFilter.trim().toLowerCase();
      this.filteredOwners = this.parkingOwners.filter(owner =>
        owner.name.toLowerCase().includes(filter) ||
        owner.businessName.toLowerCase().includes(filter) ||
        owner.location.toLowerCase().includes(filter) ||
        owner.email.toLowerCase().includes(filter) ||
        owner.phone.toLowerCase().includes(filter) ||
        owner.status.toLowerCase().includes(filter)
      );
    } else {
      this.filteredOwners = [...this.parkingOwners];
    }

    // Apply pagination
    const start = this.currentPage * this.rows;
    const end = start + this.rows;
    this.pagedOwners = this.filteredOwners.slice(start, end);
  }

  getUserInitials(name: string): string {
    if (!name) return 'PO';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  // Edit Dialog Methods
  openEditDialog(owner: any) {
    this.selectedOwner = owner;
    this.editForm.patchValue({
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      phone: owner.phone,
      businessName: owner.businessName,
      businessType: owner.businessType,
      businessAddress: owner.businessAddress,
      businessDescription: owner.businessDescription,
      totalSlots: owner.totalSlots,
      hourlyRate: owner.hourlyRate,
      dailyRate: owner.dailyRate,
      status: owner.status
    });
    this.editDialogVisible = true;
  }

  openAddDialog() {
    // TODO: Implement add dialog
    this.showToast('info', 'Info', 'Add functionality coming soon!');
  }

  closeEditDialog() {
    this.editDialogVisible = false;
    this.selectedOwner = null;
    this.editForm.reset();
  }

  saveChanges() {
    if (this.editForm.valid && this.selectedOwner) {
      this.editLoading = true;
      const formData = this.editForm.value;
      
      this.adminService.updateParkingOwner(this.selectedOwner.id, formData).subscribe({
        next: (response) => {
          this.showToast('success', 'Success', 'Parking owner updated successfully');
          this.editLoading = false;
          this.closeEditDialog();
          this.loadParkingOwners();
        },
        error: (error) => {
          console.error('Error updating parking owner:', error);
          this.editLoading = false;
          this.showToast('error', 'Error', error.error?.message || 'Failed to update parking owner');
        }
      });
    }
  }

  deleteParkingOwner(id: number) {
    if (confirm('Are you sure you want to delete this parking owner?')) {
      this.adminService.deleteParkingOwner(id).subscribe({
        next: (response) => {
          this.showToast('success', 'Success', 'Parking owner deleted successfully');
          this.loadParkingOwners();
        },
        error: (error) => {
          console.error('Error deleting parking owner:', error);
          this.showToast('error', 'Error', 'Failed to delete parking owner');
        }
      });
    }
  }

  toggleStatus(owner: any) {
    const newStatus = owner.status === 'active' ? 'inactive' : 'active';
    
    this.adminService.updateParkingOwnerStatus(owner.id, newStatus).subscribe({
      next: (response) => {
        this.showToast('success', 'Success', `Status updated to ${newStatus}`);
        this.loadParkingOwners();
      },
      error: (error) => {
        console.error('Error updating status:', error);
        this.showToast('error', 'Error', 'Failed to update status');
      }
    });
  }

  // Toast Methods
  showToast(type: string, title: string, message: string) {
    this.toastMessage = { type, title, message };
    
    // Auto hide after 5 seconds
    setTimeout(() => {
      this.hideToast();
    }, 5000);
  }

  hideToast() {
    this.toastMessage = null;
  }

  getToastIcon(type: string): string {
    switch (type) {
      case 'success': return 'pi-check-circle';
      case 'error': return 'pi-times-circle';
      case 'warning': return 'pi-exclamation-triangle';
      case 'info': return 'pi-info-circle';
      default: return 'pi-info-circle';
    }
  }

  // Utility methods for template
  isFirstPage(): boolean {
    return this.currentPage === 0;
  }

  isLastPage(): boolean {
    return this.currentPage >= Math.ceil(this.filteredOwners.length / this.rows) - 1;
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredOwners.length / this.rows);
  }

  getStartRecord(): number {
    return (this.currentPage * this.rows) + 1;
  }

  getEndRecord(): number {
    return Math.min((this.currentPage + 1) * this.rows, this.filteredOwners.length);
  }

  // Form validation helpers
  isFieldInvalid(fieldName: string): boolean {
    const field = this.editForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.editForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['minlength']) return `${fieldName} must be at least ${field.errors['minlength'].requiredLength} characters`;
      if (field.errors['email']) return 'Please enter a valid email address';
      if (field.errors['min']) return `${fieldName} must be at least ${field.errors['min'].min}`;
    }
    return '';
  }

  // Keyboard event handlers
  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.editDialogVisible) {
      this.closeEditDialog();
    }
  }

  // Prevent modal close on content click
  onModalContentClick(event: Event) {
    event.stopPropagation();
  }
}
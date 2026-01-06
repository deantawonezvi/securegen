import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { SecugenService, SGIFPCaptureResponse, EnrolledFingerprint } from '../services/secugen.service';
import { FingerprintCaptureComponent } from './fingerprint-capture.component';

@Component({
  selector: 'app-enrollment',
  standalone: true,
  imports: [CommonModule, FormsModule, FingerprintCaptureComponent],
  template: `
    <div class="enrollment-page">
      <div class="enrollment-grid">
        <!-- Capture Section -->
        <div class="capture-section">
          <app-fingerprint-capture
            title="Enroll New Fingerprint"
            subtitle="Capture fingerprint to register"
            (captured)="onFingerprintCaptured($event)">
          </app-fingerprint-capture>

          <!-- Enrollment Form -->
          <div class="enrollment-form" *ngIf="capturedFingerprint">
            <div class="form-group">
              <label>Name / Identifier</label>
              <input 
                type="text" 
                [(ngModel)]="enrollName" 
                placeholder="Enter name for this fingerprint"
                class="name-input" />
            </div>
            
            <button 
              class="btn-enroll"
              (click)="enrollFingerprint()"
              [disabled]="!enrollName.trim()">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" />
              </svg>
              Enroll Fingerprint
            </button>
          </div>
        </div>

        <!-- Enrolled List Section -->
        <div class="enrolled-section">
          <div class="section-header">
            <h3>Enrolled Fingerprints</h3>
            <span class="count-badge">{{ enrolledFingerprints.length }}</span>
          </div>

          <div class="enrolled-list" *ngIf="enrolledFingerprints.length > 0; else emptyState">
            <div class="fingerprint-card" *ngFor="let fp of enrolledFingerprints">
              <div class="card-image">
                <img *ngIf="fp.imageData" 
                     [src]="'data:image/bmp;base64,' + fp.imageData" 
                     alt="Fingerprint" />
                <div *ngIf="!fp.imageData" class="no-image">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                  </svg>
                </div>
              </div>
              
              <div class="card-info">
                <h4>{{ fp.name }}</h4>
                <div class="meta-info">
                  <span class="quality" [class]="'nfiq-' + fp.nfiq">
                    {{ getNFIQDescription(fp.nfiq || 5) }}
                  </span>
                  <span class="date">{{ fp.timestamp | date:'short' }}</span>
                </div>
              </div>
              
              <button class="btn-delete" (click)="deleteFingerprint(fp.id)" title="Delete">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                </svg>
              </button>
            </div>
          </div>

          <ng-template #emptyState>
            <div class="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <h4>No Fingerprints Enrolled</h4>
              <p>Capture a fingerprint and enroll it to get started</p>
            </div>
          </ng-template>

          <!-- Clear All Button -->
          <button 
            class="btn-clear-all" 
            *ngIf="enrolledFingerprints.length > 0"
            (click)="clearAll()">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            Clear All Enrollments
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .enrollment-page {
      padding: 24px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .enrollment-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      align-items: start;
    }

    @media (max-width: 900px) {
      .enrollment-grid {
        grid-template-columns: 1fr;
      }
    }

    .capture-section {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .enrollment-form {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 20px;
      padding: 24px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    }

    .form-group {
      margin-bottom: 20px;
    }

    .form-group label {
      display: block;
      font-size: 0.875rem;
      color: #94a3b8;
      margin-bottom: 8px;
      font-weight: 500;
    }

    .name-input {
      width: 100%;
      padding: 14px 16px;
      background: #0f172a;
      border: 2px solid #334155;
      border-radius: 12px;
      color: #e2e8f0;
      font-size: 1rem;
      transition: all 0.2s ease;
      box-sizing: border-box;
    }

    .name-input:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
    }

    .name-input::placeholder {
      color: #64748b;
    }

    .btn-enroll {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 16px 24px;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-enroll:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);
    }

    .btn-enroll:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-enroll svg {
      width: 22px;
      height: 22px;
    }

    .enrolled-section {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 24px;
      padding: 28px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    .section-header h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0;
    }

    .count-badge {
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.875rem;
      font-weight: 600;
    }

    .enrolled-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-height: 500px;
      overflow-y: auto;
      padding-right: 8px;
    }

    .enrolled-list::-webkit-scrollbar {
      width: 6px;
    }

    .enrolled-list::-webkit-scrollbar-track {
      background: #1e293b;
      border-radius: 3px;
    }

    .enrolled-list::-webkit-scrollbar-thumb {
      background: #475569;
      border-radius: 3px;
    }

    .fingerprint-card {
      display: flex;
      align-items: center;
      gap: 16px;
      background: #0f172a;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid #1e293b;
      transition: all 0.2s ease;
    }

    .fingerprint-card:hover {
      border-color: #334155;
      transform: translateX(4px);
    }

    .card-image {
      width: 56px;
      height: 64px;
      border-radius: 10px;
      overflow: hidden;
      background: #1e293b;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .card-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .card-image .no-image {
      color: #475569;
    }

    .card-image .no-image svg {
      width: 28px;
      height: 28px;
    }

    .card-info {
      flex: 1;
      min-width: 0;
    }

    .card-info h4 {
      font-size: 0.9375rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0 0 6px 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .meta-info {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 0.75rem;
    }

    .quality {
      padding: 2px 8px;
      border-radius: 6px;
      font-weight: 500;
    }

    .quality.nfiq-1 { background: rgba(16, 185, 129, 0.2); color: #10b981; }
    .quality.nfiq-2 { background: rgba(52, 211, 153, 0.2); color: #34d399; }
    .quality.nfiq-3 { background: rgba(251, 191, 36, 0.2); color: #fbbf24; }
    .quality.nfiq-4 { background: rgba(249, 115, 22, 0.2); color: #f97316; }
    .quality.nfiq-5 { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

    .date {
      color: #64748b;
    }

    .btn-delete {
      padding: 8px;
      background: transparent;
      border: none;
      color: #64748b;
      cursor: pointer;
      border-radius: 8px;
      transition: all 0.2s ease;
    }

    .btn-delete:hover {
      background: rgba(239, 68, 68, 0.1);
      color: #ef4444;
    }

    .btn-delete svg {
      width: 18px;
      height: 18px;
    }

    .empty-state {
      text-align: center;
      padding: 48px 24px;
      color: #64748b;
    }

    .empty-state svg {
      width: 64px;
      height: 64px;
      opacity: 0.4;
      margin-bottom: 16px;
    }

    .empty-state h4 {
      font-size: 1rem;
      font-weight: 600;
      color: #94a3b8;
      margin: 0 0 8px 0;
    }

    .empty-state p {
      font-size: 0.875rem;
      margin: 0;
    }

    .btn-clear-all {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 14px;
      margin-top: 20px;
      background: transparent;
      border: 1px solid #334155;
      border-radius: 12px;
      color: #94a3b8;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-clear-all:hover {
      background: rgba(239, 68, 68, 0.1);
      border-color: rgba(239, 68, 68, 0.3);
      color: #ef4444;
    }

    .btn-clear-all svg {
      width: 18px;
      height: 18px;
    }
  `]
})
export class EnrollmentComponent implements OnInit, OnDestroy {
  enrolledFingerprints: EnrolledFingerprint[] = [];
  capturedFingerprint: SGIFPCaptureResponse | null = null;
  enrollName = '';
  
  private destroy$ = new Subject<void>();

  constructor(private secugenService: SecugenService) {}

  ngOnInit(): void {
    this.secugenService.enrolledFingerprints$
      .pipe(takeUntil(this.destroy$))
      .subscribe(fingerprints => this.enrolledFingerprints = fingerprints);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFingerprintCaptured(response: SGIFPCaptureResponse): void {
    this.capturedFingerprint = response;
  }

  enrollFingerprint(): void {
    if (!this.capturedFingerprint || !this.enrollName.trim()) return;

    const enrolled = this.secugenService.enrollFingerprint(
      this.enrollName.trim(),
      this.capturedFingerprint
    );

    if (enrolled) {
      this.enrollName = '';
      this.capturedFingerprint = null;
    }
  }

  deleteFingerprint(id: string): void {
    if (confirm('Are you sure you want to delete this fingerprint?')) {
      this.secugenService.removeFingerprint(id);
    }
  }

  clearAll(): void {
    if (confirm('Are you sure you want to delete all enrolled fingerprints?')) {
      this.secugenService.clearAllFingerprints();
    }
  }

  getNFIQDescription(nfiq: number): string {
    return this.secugenService.getNFIQDescription(nfiq);
  }
}

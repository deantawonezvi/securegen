import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { SecugenService, SGIFPCaptureResponse, EnrolledFingerprint } from '../services/secugen.service';
import { FingerprintCaptureComponent } from './fingerprint-capture.component';

type VerificationMode = 'verify' | 'identify';

interface VerificationResult {
  success: boolean;
  mode: VerificationMode;
  score: number;
  matchedFingerprint?: EnrolledFingerprint;
  message: string;
}

@Component({
  selector: 'app-verification',
  standalone: true,
  imports: [CommonModule, FormsModule, FingerprintCaptureComponent],
  template: `
    <div class="verification-page">
      <div class="verification-container">
        <!-- Mode Selection -->
        <div class="mode-selector">
          <button 
            class="mode-btn" 
            [class.active]="mode === 'identify'"
            (click)="setMode('identify')">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
            </svg>
            <span>1:N Identify</span>
            <small>Search all enrolled</small>
          </button>
          
          <button 
            class="mode-btn" 
            [class.active]="mode === 'verify'"
            (click)="setMode('verify')">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <span>1:1 Verify</span>
            <small>Match specific user</small>
          </button>
        </div>

        <!-- User Selection (for verify mode) -->
        <div class="user-selection" *ngIf="mode === 'verify'">
          <label>Select User to Verify</label>
          <div class="user-grid" *ngIf="enrolledFingerprints.length > 0; else noUsersMessage">
            <button 
              *ngFor="let fp of enrolledFingerprints"
              class="user-card"
              [class.selected]="selectedFingerprint?.id === fp.id"
              (click)="selectFingerprint(fp)">
              <div class="user-avatar">
                <img *ngIf="fp.imageData" 
                     [src]="'data:image/bmp;base64,' + fp.imageData" 
                     alt="Fingerprint" />
                <svg *ngIf="!fp.imageData" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
                </svg>
              </div>
              <span class="user-name">{{ fp.name }}</span>
            </button>
          </div>
          <ng-template #noUsersMessage>
            <div class="no-users">
              <p>No enrolled fingerprints. Please enroll fingerprints first.</p>
            </div>
          </ng-template>
        </div>

        <!-- Threshold Setting -->
        <div class="threshold-setting">
          <div class="threshold-header">
            <label>Match Threshold</label>
            <span class="threshold-value">{{ matchThreshold }}</span>
          </div>
          <input 
            type="range" 
            [(ngModel)]="matchThreshold" 
            min="50" 
            max="199" 
            class="threshold-slider" />
          <div class="threshold-labels">
            <span>Loose (50)</span>
            <span>Strict (199)</span>
          </div>
        </div>

        <!-- Capture Component -->
        <app-fingerprint-capture
          [title]="mode === 'identify' ? 'Identify Fingerprint' : 'Verify Fingerprint'"
          [subtitle]="mode === 'identify' ? 'Scan to search enrolled users' : 'Scan to verify selected user'"
          [allowSettings]="false"
          (captured)="onFingerprintCaptured($event)">
        </app-fingerprint-capture>

        <!-- Verify Button (for verify mode when fingerprint captured) -->
        <div class="verify-action" *ngIf="capturedTemplate && mode === 'verify' && selectedFingerprint">
          <button class="btn-verify" (click)="performVerification()" [disabled]="isVerifying">
            <svg *ngIf="!isVerifying" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <span>{{ isVerifying ? 'Verifying...' : 'Verify Identity' }}</span>
          </button>
        </div>

        <!-- Result Display -->
        <div class="result-display" *ngIf="verificationResult" [class.success]="verificationResult.success" [class.failure]="!verificationResult.success">
          <div class="result-icon">
            <svg *ngIf="verificationResult.success" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <svg *ngIf="!verificationResult.success" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
          </div>
          
          <div class="result-info">
            <h4>{{ verificationResult.success ? 'Match Found!' : 'No Match' }}</h4>
            <p>{{ verificationResult.message }}</p>
          </div>

          <div class="result-details">
            <div class="score-display">
              <div class="score-circle" [style.--score-percent]="(verificationResult.score / 199) * 100 + '%'">
                <span class="score-value">{{ verificationResult.score }}</span>
                <span class="score-label">Score</span>
              </div>
            </div>
            
            <div class="match-details" *ngIf="verificationResult.matchedFingerprint">
              <div class="matched-user">
                <span class="label">Matched User</span>
                <span class="value">{{ verificationResult.matchedFingerprint.name }}</span>
              </div>
              <div class="confidence">
                <span class="label">Confidence</span>
                <span class="value">{{ getMatchConfidence(verificationResult.score) }}</span>
              </div>
            </div>
          </div>

          <button class="btn-reset" (click)="resetVerification()">
            Start New Verification
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .verification-page {
      padding: 24px;
      max-width: 600px;
      margin: 0 auto;
    }

    .verification-container {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .mode-selector {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .mode-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 20px 16px;
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border: 2px solid #334155;
      border-radius: 16px;
      color: #94a3b8;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .mode-btn:hover {
      border-color: #475569;
    }

    .mode-btn.active {
      border-color: #3b82f6;
      background: linear-gradient(145deg, #1e3a5f 0%, #1a2744 100%);
      color: #e2e8f0;
    }

    .mode-btn svg {
      width: 28px;
      height: 28px;
    }

    .mode-btn span {
      font-size: 0.9375rem;
      font-weight: 600;
    }

    .mode-btn small {
      font-size: 0.75rem;
      opacity: 0.7;
    }

    .user-selection {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 16px;
      padding: 20px;
    }

    .user-selection label {
      display: block;
      font-size: 0.875rem;
      color: #94a3b8;
      margin-bottom: 12px;
      font-weight: 500;
    }

    .user-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      gap: 12px;
    }

    .user-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 12px;
      background: #0f172a;
      border: 2px solid #1e293b;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .user-card:hover {
      border-color: #334155;
    }

    .user-card.selected {
      border-color: #3b82f6;
      background: rgba(59, 130, 246, 0.1);
    }

    .user-avatar {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      overflow: hidden;
      background: #1e293b;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .user-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .user-avatar svg {
      width: 24px;
      height: 24px;
      color: #64748b;
    }

    .user-name {
      font-size: 0.75rem;
      color: #e2e8f0;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .no-users {
      text-align: center;
      padding: 24px;
      color: #64748b;
    }

    .threshold-setting {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 16px;
      padding: 20px;
    }

    .threshold-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .threshold-header label {
      font-size: 0.875rem;
      color: #94a3b8;
      font-weight: 500;
    }

    .threshold-value {
      font-size: 1.25rem;
      font-weight: 700;
      color: #3b82f6;
    }

    .threshold-slider {
      width: 100%;
      height: 8px;
      border-radius: 4px;
      background: #1e293b;
      appearance: none;
      outline: none;
    }

    .threshold-slider::-webkit-slider-thumb {
      appearance: none;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      cursor: pointer;
      box-shadow: 0 2px 10px rgba(59, 130, 246, 0.4);
    }

    .threshold-labels {
      display: flex;
      justify-content: space-between;
      margin-top: 8px;
      font-size: 0.75rem;
      color: #64748b;
    }

    .verify-action {
      margin-top: -8px;
    }

    .btn-verify {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 16px 24px;
      background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-verify:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 25px rgba(139, 92, 246, 0.4);
    }

    .btn-verify:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-verify svg {
      width: 22px;
      height: 22px;
    }

    .result-display {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 20px;
      padding: 28px;
      text-align: center;
      border: 2px solid #334155;
      animation: slideIn 0.3s ease;
    }

    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .result-display.success {
      border-color: #10b981;
      background: linear-gradient(145deg, #0d2d1a 0%, #0a2216 100%);
    }

    .result-display.failure {
      border-color: #ef4444;
      background: linear-gradient(145deg, #2d0d0d 0%, #220a0a 100%);
    }

    .result-icon {
      margin-bottom: 16px;
    }

    .result-icon svg {
      width: 64px;
      height: 64px;
    }

    .result-display.success .result-icon svg {
      color: #10b981;
    }

    .result-display.failure .result-icon svg {
      color: #ef4444;
    }

    .result-info h4 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0 0 8px 0;
    }

    .result-display.success .result-info h4 {
      color: #10b981;
    }

    .result-display.failure .result-info h4 {
      color: #ef4444;
    }

    .result-info p {
      font-size: 0.9375rem;
      color: #94a3b8;
      margin: 0;
    }

    .result-details {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 32px;
      margin: 24px 0;
      padding: 20px 0;
      border-top: 1px solid #334155;
      border-bottom: 1px solid #334155;
    }

    .score-display {
      flex-shrink: 0;
    }

    .score-circle {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: conic-gradient(
        #3b82f6 var(--score-percent, 0%),
        #1e293b var(--score-percent, 0%)
      );
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
    }

    .score-circle::before {
      content: '';
      position: absolute;
      inset: 6px;
      border-radius: 50%;
      background: #0f172a;
    }

    .score-value {
      position: relative;
      font-size: 1.5rem;
      font-weight: 700;
      color: #e2e8f0;
    }

    .score-label {
      position: relative;
      font-size: 0.625rem;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .match-details {
      text-align: left;
    }

    .matched-user, .confidence {
      margin-bottom: 8px;
    }

    .matched-user .label, .confidence .label {
      display: block;
      font-size: 0.6875rem;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }

    .matched-user .value, .confidence .value {
      font-size: 0.9375rem;
      font-weight: 600;
      color: #e2e8f0;
    }

    .btn-reset {
      padding: 12px 24px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 10px;
      color: #94a3b8;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-reset:hover {
      background: #334155;
      color: #e2e8f0;
    }
  `]
})
export class VerificationComponent implements OnInit, OnDestroy {
  mode: VerificationMode = 'identify';
  matchThreshold = 100;
  enrolledFingerprints: EnrolledFingerprint[] = [];
  selectedFingerprint: EnrolledFingerprint | null = null;
  capturedTemplate: string | null = null;
  isVerifying = false;
  verificationResult: VerificationResult | null = null;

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

  setMode(mode: VerificationMode): void {
    this.mode = mode;
    this.resetVerification();
  }

  selectFingerprint(fp: EnrolledFingerprint): void {
    this.selectedFingerprint = fp;
    this.verificationResult = null;
  }

  onFingerprintCaptured(response: SGIFPCaptureResponse): void {
    if (response.ErrorCode === 0 && response.TemplateBase64) {
      this.capturedTemplate = response.TemplateBase64;
      
      // Auto-verify for identify mode
      if (this.mode === 'identify') {
        this.performIdentification();
      }
    }
  }

  performVerification(): void {
    if (!this.capturedTemplate || !this.selectedFingerprint) return;
    
    this.isVerifying = true;
    
    this.secugenService.verify(this.capturedTemplate, this.selectedFingerprint.template, this.matchThreshold)
      .subscribe({
        next: (result) => {
          this.isVerifying = false;
          this.verificationResult = {
            success: result.matched,
            mode: 'verify',
            score: result.score,
            matchedFingerprint: result.matched ? this.selectedFingerprint! : undefined,
            message: result.matched 
              ? `Identity verified for ${this.selectedFingerprint!.name}` 
              : `Fingerprint does not match ${this.selectedFingerprint!.name}`
          };
        },
        error: (err) => {
          this.isVerifying = false;
          this.verificationResult = {
            success: false,
            mode: 'verify',
            score: 0,
            message: err.message
          };
        }
      });
  }

  performIdentification(): void {
    if (!this.capturedTemplate) return;
    
    this.isVerifying = true;
    
    this.secugenService.identify(this.capturedTemplate, this.matchThreshold)
      .subscribe({
        next: (result) => {
          this.isVerifying = false;
          this.verificationResult = {
            success: result.matched,
            mode: 'identify',
            score: result.score,
            matchedFingerprint: result.fingerprint,
            message: result.matched && result.fingerprint
              ? `Identified as ${result.fingerprint.name}`
              : 'No matching fingerprint found in database'
          };
        },
        error: (err) => {
          this.isVerifying = false;
          this.verificationResult = {
            success: false,
            mode: 'identify',
            score: 0,
            message: err.message
          };
        }
      });
  }

  resetVerification(): void {
    this.capturedTemplate = null;
    this.verificationResult = null;
    if (this.mode === 'identify') {
      this.selectedFingerprint = null;
    }
  }

  getMatchConfidence(score: number): string {
    return this.secugenService.getMatchConfidence(score);
  }
}

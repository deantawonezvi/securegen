import { Component, OnInit, OnDestroy, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { SecugenService, SGIFPCaptureResponse, SGIFPCaptureParams } from '../services/secugen.service';

@Component({
  selector: 'app-fingerprint-capture',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="capture-container">
      <div class="capture-header">
        <h3>{{ title }}</h3>
        <p class="subtitle">{{ subtitle }}</p>
      </div>

      <div class="fingerprint-display" [class.capturing]="isCapturing" [class.success]="captureSuccess" [class.error]="captureError">
        <div class="fingerprint-frame">
          <div class="scan-line" *ngIf="isCapturing"></div>
          
          <!-- Fingerprint Image -->
          <img *ngIf="fingerprintImage && !isCapturing" 
               [src]="'data:image/bmp;base64,' + fingerprintImage" 
               alt="Captured fingerprint"
               class="fingerprint-image" />
          
          <!-- Placeholder when no image -->
          <div *ngIf="!fingerprintImage && !isCapturing" class="placeholder">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
            </svg>
            <span>Place finger on reader</span>
          </div>

          <!-- Capturing state -->
          <div *ngIf="isCapturing" class="capturing-indicator">
            <div class="pulse-ring"></div>
            <span>Scanning...</span>
          </div>
        </div>

        <!-- Quality indicators -->
        <div class="quality-indicators" *ngIf="lastCapture && lastCapture.ErrorCode === 0">
          <div class="quality-item">
            <span class="label">Quality</span>
            <span class="value" [class]="'nfiq-' + lastCapture.NFIQ">
              {{ getNFIQDescription(lastCapture.NFIQ || 5) }}
            </span>
          </div>
          <div class="quality-item">
            <span class="label">NFIQ</span>
            <span class="value">{{ lastCapture.NFIQ }}/5</span>
          </div>
          <div class="quality-item">
            <span class="label">Resolution</span>
            <span class="value">{{ lastCapture.ImageDPI }} DPI</span>
          </div>
        </div>
      </div>

      <!-- Error message -->
      <div class="error-message" *ngIf="errorMessage">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
        </svg>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Success message -->
      <div class="success-message" *ngIf="successMessage">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
        </svg>
        <span>{{ successMessage }}</span>
      </div>

      <!-- Capture settings -->
      <div class="capture-settings" *ngIf="showSettings">
        <div class="setting-item">
          <label>Template Format</label>
          <select [(ngModel)]="templateFormat">
            <option value="ISO">ISO</option>
            <option value="ANSI">ANSI</option>
          </select>
        </div>
        <div class="setting-item">
          <label>Timeout (ms)</label>
          <input type="number" [(ngModel)]="timeout" min="1000" max="60000" step="1000" />
        </div>
        <div class="setting-item">
          <label>Fake Detection</label>
          <select [(ngModel)]="fakeDetection">
            <option [value]="0">Off</option>
            <option [value]="1">Level 1</option>
            <option [value]="2">Level 2</option>
            <option [value]="3">Level 3</option>
          </select>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="action-buttons">
        <button 
          class="btn-capture" 
          (click)="captureFingerprint()"
          [disabled]="isCapturing">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
          </svg>
          {{ isCapturing ? 'Scanning...' : 'Capture Fingerprint' }}
        </button>
        
        <button 
          class="btn-secondary" 
          (click)="toggleSettings()"
          *ngIf="allowSettings">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" />
          </svg>
          Settings
        </button>

        <button 
          class="btn-clear" 
          (click)="clearCapture()"
          *ngIf="fingerprintImage">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
          Clear
        </button>
      </div>
    </div>
  `,
  styles: [`
    .capture-container {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 24px;
      padding: 32px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
      max-width: 420px;
      margin: 0 auto;
    }

    .capture-header {
      text-align: center;
      margin-bottom: 24px;
    }

    .capture-header h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.5rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0 0 8px 0;
      letter-spacing: -0.025em;
    }

    .subtitle {
      font-size: 0.875rem;
      color: #94a3b8;
      margin: 0;
    }

    .fingerprint-display {
      background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
      border-radius: 20px;
      padding: 24px;
      margin-bottom: 20px;
      border: 2px solid #334155;
      transition: all 0.3s ease;
    }

    .fingerprint-display.capturing {
      border-color: #3b82f6;
      box-shadow: 0 0 30px rgba(59, 130, 246, 0.3);
    }

    .fingerprint-display.success {
      border-color: #10b981;
      box-shadow: 0 0 30px rgba(16, 185, 129, 0.3);
    }

    .fingerprint-display.error {
      border-color: #ef4444;
      box-shadow: 0 0 30px rgba(239, 68, 68, 0.3);
    }

    .fingerprint-frame {
      position: relative;
      width: 200px;
      height: 240px;
      margin: 0 auto 16px;
      background: #0f172a;
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .scan-line {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: linear-gradient(90deg, transparent, #3b82f6, transparent);
      animation: scan 2s ease-in-out infinite;
    }

    @keyframes scan {
      0%, 100% { top: 0; opacity: 0.5; }
      50% { top: calc(100% - 4px); opacity: 1; }
    }

    .fingerprint-image {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 8px;
    }

    .placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      color: #64748b;
    }

    .placeholder svg {
      width: 80px;
      height: 80px;
      opacity: 0.5;
    }

    .placeholder span {
      font-size: 0.875rem;
    }

    .capturing-indicator {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      color: #3b82f6;
    }

    .pulse-ring {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      border: 4px solid #3b82f6;
      animation: pulse 1.5s ease-out infinite;
    }

    @keyframes pulse {
      0% { transform: scale(0.8); opacity: 1; }
      100% { transform: scale(1.4); opacity: 0; }
    }

    .quality-indicators {
      display: flex;
      justify-content: space-around;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #334155;
    }

    .quality-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .quality-item .label {
      font-size: 0.75rem;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .quality-item .value {
      font-size: 0.875rem;
      font-weight: 600;
      color: #e2e8f0;
    }

    .value.nfiq-1 { color: #10b981; }
    .value.nfiq-2 { color: #34d399; }
    .value.nfiq-3 { color: #fbbf24; }
    .value.nfiq-4 { color: #f97316; }
    .value.nfiq-5 { color: #ef4444; }

    .error-message, .success-message {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: 12px;
      margin-bottom: 16px;
      font-size: 0.875rem;
    }

    .error-message {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #fca5a5;
    }

    .error-message svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      color: #ef4444;
    }

    .success-message {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #6ee7b7;
    }

    .success-message svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      color: #10b981;
    }

    .capture-settings {
      background: #0f172a;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 16px;
      display: grid;
      gap: 12px;
    }

    .setting-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .setting-item label {
      font-size: 0.875rem;
      color: #94a3b8;
    }

    .setting-item select,
    .setting-item input {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 8px 12px;
      color: #e2e8f0;
      font-size: 0.875rem;
      width: 120px;
    }

    .setting-item select:focus,
    .setting-item input:focus {
      outline: none;
      border-color: #3b82f6;
    }

    .action-buttons {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .btn-capture {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 14px 24px;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-capture:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(59, 130, 246, 0.4);
    }

    .btn-capture:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-capture svg {
      width: 20px;
      height: 20px;
    }

    .btn-secondary, .btn-clear {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 14px 16px;
      background: #1e293b;
      color: #94a3b8;
      border: 1px solid #334155;
      border-radius: 12px;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-secondary:hover, .btn-clear:hover {
      background: #334155;
      color: #e2e8f0;
    }

    .btn-secondary svg, .btn-clear svg {
      width: 18px;
      height: 18px;
    }
  `]
})
export class FingerprintCaptureComponent implements OnInit, OnDestroy {
  @Input() title = 'Fingerprint Capture';
  @Input() subtitle = 'Place your finger on the reader';
  @Input() allowSettings = true;
  @Output() captured = new EventEmitter<SGIFPCaptureResponse>();
  @Output() captureError = new EventEmitter<string>();

  isCapturing = false;
  fingerprintImage: string | null = null;
  lastCapture: SGIFPCaptureResponse | null = null;
  errorMessage = '';
  successMessage = '';
  showSettings = false;
  captureSuccess = false;

  // Settings
  templateFormat: 'ISO' | 'ANSI' = 'ISO';
  timeout = 10000;
  fakeDetection = 0;

  private destroy$ = new Subject<void>();

  constructor(private secugenService: SecugenService) {}

  ngOnInit(): void {
    this.secugenService.isCapturing$
      .pipe(takeUntil(this.destroy$))
      .subscribe(capturing => this.isCapturing = capturing);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  captureFingerprint(): void {
    this.clearMessages();
    this.captureSuccess = false;

    const params: SGIFPCaptureParams = {
      TemplateFormat: this.templateFormat,
      Timeout: this.timeout,
      FakeDetection: this.fakeDetection
    };

    this.secugenService.capture(params).subscribe({
      next: (response) => {
        this.lastCapture = response;
        
        if (response.ErrorCode === 0) {
          this.fingerprintImage = response.BMPBase64 || null;
          this.captureSuccess = true;
          this.successMessage = 'Fingerprint captured successfully!';
          this.captured.emit(response);
          
          // Clear success state after animation
          setTimeout(() => this.captureSuccess = false, 2000);
        } else {
          this.errorMessage = this.secugenService.getErrorMessage(response.ErrorCode);
          this.captureError.emit(this.errorMessage);
        }
      },
      error: (error) => {
        this.errorMessage = error.message;
        this.captureError.emit(this.errorMessage);
      }
    });
  }

  toggleSettings(): void {
    this.showSettings = !this.showSettings;
  }

  clearCapture(): void {
    this.fingerprintImage = null;
    this.lastCapture = null;
    this.clearMessages();
    this.captureSuccess = false;
  }

  clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  getNFIQDescription(nfiq: number): string {
    return this.secugenService.getNFIQDescription(nfiq);
  }
}

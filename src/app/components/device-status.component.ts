import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil, interval } from 'rxjs';
import { SecugenService, SGIFPCaptureResponse } from '../services/secugen.service';

interface DeviceStatus {
  connected: boolean;
  model: string;
  serial: string;
  lastChecked: Date;
  manufacturer: string;
}

@Component({
  selector: 'app-device-status',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="device-status-container">
      <div class="status-header">
        <h3>Device Status</h3>
        <button class="btn-refresh" (click)="checkDeviceStatus()" [disabled]="isChecking">
          <svg [class.spinning]="isChecking" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>

      <div class="device-card" *ngIf="deviceStatus?.connected; else disconnectedState">
        <div class="status-indicator connected">
          <div class="pulse-dot"></div>
          <span>Connected</span>
        </div>

        <div class="device-image">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="12" cy="12" r="3" />
            <path d="M12 9v-2M12 17v-2M9 12h-2M17 12h-2" />
          </svg>
        </div>

        <div class="device-details">
          <div class="detail-row">
            <span class="label">Manufacturer</span>
            <span class="value">{{ deviceStatus?.manufacturer || 'SecuGen' }}</span>
          </div>
          <div class="detail-row">
            <span class="label">Model</span>
            <span class="value">{{ deviceStatus?.model }}</span>
          </div>
          <div class="detail-row">
            <span class="label">Serial Number</span>
            <span class="value serial">{{ deviceStatus?.serial }}</span>
          </div>
          <div class="detail-row">
            <span class="label">Last Checked</span>
            <span class="value">{{ deviceStatus?.lastChecked | date:'medium' }}</span>
          </div>
        </div>

        <div class="ready-banner">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          <span>Ready to capture fingerprints</span>
        </div>
      </div>

      <ng-template #disconnectedState>
        <div class="device-card disconnected">
          <div class="status-indicator disconnected">
            <div class="status-dot"></div>
            <span>Disconnected</span>
          </div>

          <div class="device-image inactive">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="12" cy="12" r="3" />
              <line x1="4" y1="4" x2="20" y2="20" stroke-width="2" />
            </svg>
          </div>

          <div class="error-info" *ngIf="errorMessage">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            <span>{{ errorMessage }}</span>
          </div>

          <div class="troubleshooting">
            <h4>Troubleshooting</h4>
            <ul>
              <li>Ensure the SecuGen fingerprint reader is connected via USB</li>
              <li>Verify the SgiBioSrv service is running on your computer</li>
              <li>Check if the device drivers are properly installed</li>
              <li>Try disconnecting and reconnecting the device</li>
            </ul>
          </div>

          <button class="btn-retry" (click)="checkDeviceStatus()" [disabled]="isChecking">
            <svg [class.spinning]="isChecking" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
            </svg>
            {{ isChecking ? 'Checking...' : 'Retry Connection' }}
          </button>
        </div>
      </ng-template>

      <div class="service-info">
        <div class="info-row">
          <span class="label">WebAPI Endpoint</span>
          <code>https://localhost:8000</code>
        </div>
        <div class="info-row">
          <span class="label">Auto-check Interval</span>
          <span>30 seconds</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .device-status-container {
      max-width: 480px;
      margin: 0 auto;
      padding: 24px;
    }

    .status-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .status-header h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0;
    }

    .btn-refresh {
      padding: 8px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      color: #94a3b8;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-refresh:hover:not(:disabled) {
      background: #334155;
      color: #e2e8f0;
    }

    .btn-refresh:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-refresh svg {
      width: 20px;
      height: 20px;
    }

    .btn-refresh svg.spinning {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .device-card {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 20px;
      padding: 28px;
      border: 2px solid #334155;
      margin-bottom: 20px;
    }

    .device-card.disconnected {
      border-color: #ef4444;
      opacity: 0.9;
    }

    .status-indicator {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 24px;
    }

    .status-indicator.connected span {
      color: #10b981;
      font-weight: 600;
    }

    .status-indicator.disconnected span {
      color: #ef4444;
      font-weight: 600;
    }

    .pulse-dot {
      width: 12px;
      height: 12px;
      background: #10b981;
      border-radius: 50%;
      position: relative;
    }

    .pulse-dot::before {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 2px solid #10b981;
      animation: pulse 2s ease-out infinite;
    }

    @keyframes pulse {
      0% { transform: scale(1); opacity: 1; }
      100% { transform: scale(2); opacity: 0; }
    }

    .status-dot {
      width: 12px;
      height: 12px;
      background: #ef4444;
      border-radius: 50%;
    }

    .device-image {
      display: flex;
      justify-content: center;
      margin-bottom: 24px;
    }

    .device-image svg {
      width: 120px;
      height: 120px;
      color: #3b82f6;
    }

    .device-image.inactive svg {
      color: #64748b;
      opacity: 0.5;
    }

    .device-details {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #0f172a;
      border-radius: 10px;
    }

    .detail-row .label {
      font-size: 0.8125rem;
      color: #64748b;
    }

    .detail-row .value {
      font-size: 0.875rem;
      color: #e2e8f0;
      font-weight: 500;
    }

    .detail-row .value.serial {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.75rem;
    }

    .ready-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-top: 24px;
      padding: 14px;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: 12px;
      color: #10b981;
      font-weight: 500;
    }

    .ready-banner svg {
      width: 20px;
      height: 20px;
    }

    .error-info {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 20px;
      padding: 14px;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 12px;
      color: #fca5a5;
      font-size: 0.875rem;
    }

    .error-info svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      color: #ef4444;
    }

    .troubleshooting {
      background: #0f172a;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 20px;
    }

    .troubleshooting h4 {
      font-size: 0.875rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0 0 12px 0;
    }

    .troubleshooting ul {
      margin: 0;
      padding-left: 20px;
      color: #94a3b8;
      font-size: 0.8125rem;
      line-height: 1.8;
    }

    .btn-retry {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 14px 24px;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      border: none;
      border-radius: 12px;
      font-size: 0.9375rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-retry:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(59, 130, 246, 0.4);
    }

    .btn-retry:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-retry svg {
      width: 18px;
      height: 18px;
    }

    .service-info {
      background: #0f172a;
      border-radius: 12px;
      padding: 16px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
    }

    .info-row:not(:last-child) {
      border-bottom: 1px solid #1e293b;
    }

    .info-row .label {
      font-size: 0.8125rem;
      color: #64748b;
    }

    .info-row code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.75rem;
      color: #94a3b8;
      background: #1e293b;
      padding: 4px 8px;
      border-radius: 6px;
    }

    .info-row span:not(.label) {
      font-size: 0.8125rem;
      color: #94a3b8;
    }
  `]
})
export class DeviceStatusComponent implements OnInit, OnDestroy {
  deviceStatus: DeviceStatus | null = null;
  isChecking = false;
  errorMessage = '';

  private destroy$ = new Subject<void>();
  private checkInterval = 30000; // 30 seconds

  constructor(private secugenService: SecugenService) {}

  ngOnInit(): void {
    this.checkDeviceStatus();
    
    // Auto-check every 30 seconds
    interval(this.checkInterval)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.checkDeviceStatus());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  checkDeviceStatus(): void {
    this.isChecking = true;
    this.errorMessage = '';

    // Quick capture with short timeout to check device status
    this.secugenService.capture({ Timeout: 3000 }).subscribe({
      next: (response) => {
        this.isChecking = false;
        if (response.ErrorCode === 0 || response.ErrorCode === 54) {
          // Device connected (success or timeout means device is present)
          this.deviceStatus = {
            connected: response.ErrorCode === 0,
            model: response.Model || 'Unknown',
            serial: response.SerialNumber || 'Unknown',
            lastChecked: new Date(),
            manufacturer: response.Manufacturer || 'SecuGen'
          };
          
          // If just timeout, still show as connected but waiting
          if (response.ErrorCode === 54) {
            this.deviceStatus.connected = true;
          }
        } else {
          this.handleDeviceError(response.ErrorCode);
        }
      },
      error: (err) => {
        this.isChecking = false;
        this.deviceStatus = {
          connected: false,
          model: '',
          serial: '',
          lastChecked: new Date(),
          manufacturer: ''
        };
        this.errorMessage = err.message;
      }
    });
  }

  private handleDeviceError(errorCode: number): void {
    this.deviceStatus = {
      connected: false,
      model: '',
      serial: '',
      lastChecked: new Date(),
      manufacturer: ''
    };
    this.errorMessage = this.secugenService.getErrorMessage(errorCode);
  }
}

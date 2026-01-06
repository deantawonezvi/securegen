import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FingerprintCaptureComponent } from '../components/fingerprint-capture.component';
import { SGIFPCaptureResponse } from '../services/secugen.service';

@Component({
  selector: 'app-capture-page',
  standalone: true,
  imports: [CommonModule, FingerprintCaptureComponent],
  template: `
    <div class="page-container">
      <div class="page-header">
        <h2>Fingerprint Capture</h2>
        <p>Capture a single fingerprint and view the template data</p>
      </div>

      <div class="capture-wrapper">
        <app-fingerprint-capture
          title="Capture Fingerprint"
          subtitle="Place your finger on the reader to capture"
          [allowSettings]="true"
          (captured)="onCaptured($event)">
        </app-fingerprint-capture>
      </div>

      <!-- Template Data Display -->
      <div class="template-data" *ngIf="capturedData">
        <h3>Captured Data</h3>
        
        <div class="data-grid">
          <div class="data-card">
            <div class="card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="card-content">
              <span class="label">Device Model</span>
              <span class="value">{{ capturedData.Model }}</span>
            </div>
          </div>

          <div class="data-card">
            <div class="card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z" />
              </svg>
            </div>
            <div class="card-content">
              <span class="label">Image Quality</span>
              <span class="value">{{ capturedData.ImageQuality }}%</span>
            </div>
          </div>

          <div class="data-card">
            <div class="card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="card-content">
              <span class="label">Resolution</span>
              <span class="value">{{ capturedData.ImageDPI }} DPI</span>
            </div>
          </div>

          <div class="data-card">
            <div class="card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="card-content">
              <span class="label">Image Size</span>
              <span class="value">{{ capturedData.ImageWidth }} × {{ capturedData.ImageHeight }}</span>
            </div>
          </div>
        </div>

        <!-- Template Preview -->
        <div class="template-preview">
          <h4>Template Data (Base64)</h4>
          <div class="template-code">
            <code>{{ capturedData.TemplateBase64 | slice:0:200 }}...</code>
          </div>
          <div class="template-actions">
            <button class="btn-copy" (click)="copyTemplate()">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path d="M8 2a1 1 0 000 2h2a1 1 0 100-2H8z" />
                <path d="M3 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v6h-4.586l1.293-1.293a1 1 0 00-1.414-1.414l-3 3a1 1 0 000 1.414l3 3a1 1 0 001.414-1.414L10.414 13H15v3a2 2 0 01-2 2H5a2 2 0 01-2-2V5zM15 11h2a1 1 0 110 2h-2v-2z" />
              </svg>
              Copy Template
            </button>
            <span class="template-length">{{ capturedData.TemplateBase64?.length || 0 }} characters</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container {
      max-width: 900px;
      margin: 0 auto;
    }

    .page-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .page-header h2 {
      font-family: 'Outfit', sans-serif;
      font-size: 2rem;
      font-weight: 700;
      color: #e2e8f0;
      margin: 0 0 8px 0;
      letter-spacing: -0.025em;
    }

    .page-header p {
      color: #64748b;
      font-size: 1rem;
      margin: 0;
    }

    .capture-wrapper {
      margin-bottom: 32px;
    }

    .template-data {
      background: linear-gradient(145deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 24px;
      padding: 28px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }

    .template-data h3 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 600;
      color: #e2e8f0;
      margin: 0 0 20px 0;
    }

    .data-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .data-card {
      display: flex;
      align-items: center;
      gap: 14px;
      background: #0f172a;
      padding: 16px;
      border-radius: 14px;
      border: 1px solid #1e293b;
    }

    .card-icon {
      width: 44px;
      height: 44px;
      background: rgba(59, 130, 246, 0.1);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .card-icon svg {
      width: 22px;
      height: 22px;
      color: #3b82f6;
    }

    .card-content {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .card-content .label {
      font-size: 0.75rem;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .card-content .value {
      font-size: 1rem;
      font-weight: 600;
      color: #e2e8f0;
    }

    .template-preview {
      background: #0f172a;
      border-radius: 16px;
      padding: 20px;
      border: 1px solid #1e293b;
    }

    .template-preview h4 {
      font-size: 0.875rem;
      font-weight: 600;
      color: #94a3b8;
      margin: 0 0 12px 0;
    }

    .template-code {
      background: #020617;
      border-radius: 10px;
      padding: 16px;
      overflow-x: auto;
      margin-bottom: 16px;
    }

    .template-code code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.75rem;
      color: #94a3b8;
      word-break: break-all;
    }

    .template-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .btn-copy {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 10px;
      color: #94a3b8;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-copy:hover {
      background: #334155;
      color: #e2e8f0;
    }

    .btn-copy svg {
      width: 18px;
      height: 18px;
    }

    .template-length {
      font-size: 0.75rem;
      color: #64748b;
    }
  `]
})
export class CapturePageComponent {
  capturedData: SGIFPCaptureResponse | null = null;

  onCaptured(data: SGIFPCaptureResponse): void {
    this.capturedData = data;
  }

  copyTemplate(): void {
    if (this.capturedData?.TemplateBase64) {
      navigator.clipboard.writeText(this.capturedData.TemplateBase64);
    }
  }
}

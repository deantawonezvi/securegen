import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

// Interfaces based on SecuGen WebAPI documentation
export interface SGIFPCaptureParams {
  Licstr?: string;
  FakeDetection?: number;
  Timeout?: number;
  Quality?: number;
  TemplateFormat?: 'ISO' | 'ANSI';
  ImageWSQRate?: number;
}

export interface SGIFPCaptureResponse {
  ErrorCode: number;
  Manufacturer?: string;
  Model?: string;
  SerialNumber?: string;
  ImageWidth?: number;
  ImageHeight?: number;
  ImageDPI?: number;
  ImageQuality?: number;
  NFIQ?: number;
  ImageDataBase64?: string;
  BMPBase64?: string;
  TemplateBase64?: string;
  WSQImageSize?: number;
  WSQImage?: string;
}

export interface SGIMatchScoreParams {
  Licstr?: string;
  Template1: string;
  Template2: string;
  TemplateFormat?: 'ISO' | 'ANSI';
}

export interface SGIMatchScoreResponse {
  ErrorCode: number;
  MatchingScore?: number;
}

export interface EnrolledFingerprint {
  id: string;
  name: string;
  template: string;
  timestamp: Date;
  imageData?: string;
  quality?: number;
  nfiq?: number;
}

export const ERROR_CODES: { [key: number]: string } = {
  0: 'No error',
  1: 'Creation failed (fingerprint reader not correctly installed or driver files error)',
  2: 'Function failed (wrong type of fingerprint reader or not correctly installed)',
  3: 'Internal (invalid parameters to sensor API)',
  5: 'DLL load failed',
  6: 'DLL load failed for driver',
  7: 'DLL load failed for algorithm',
  51: 'System file load failure',
  52: 'Sensor chip initialization failed',
  53: 'Sensor line dropped',
  54: 'Timeout',
  55: 'Device not found',
  56: 'Driver load failed',
  57: 'Wrong image',
  58: 'Lack of bandwidth',
  59: 'Device busy',
  60: 'Cannot get serial number of the device',
  61: 'Unsupported device',
  101: 'Very low minutiae count',
  102: 'Wrong template type',
  103: 'Invalid template',
  104: 'Invalid template',
  105: 'Could not extract features',
  106: 'Match failed',
  1000: 'No memory',
  4000: 'Invalid parameter passed to service',
  2000: 'Internal error',
  3000: 'Internal error extended',
  6000: 'Certificate error cannot decode',
  10001: 'License error',
  10002: 'Invalid domain',
  10003: 'License expired',
  10004: 'WebAPI may not have received the origin header from the browser'
};

@Injectable({
  providedIn: 'root'
})
export class SecugenService {
  private baseUrl = 'https://localhost:8443';
  private licenseKey = ''; // Set your license key here

  // State management
  private enrolledFingerprints = new BehaviorSubject<EnrolledFingerprint[]>([]);
  private isCapturing = new BehaviorSubject<boolean>(false);
  private lastCaptureResult = new BehaviorSubject<SGIFPCaptureResponse | null>(null);
  private deviceInfo = new BehaviorSubject<{ model: string; serial: string } | null>(null);

  // Public observables
  enrolledFingerprints$ = this.enrolledFingerprints.asObservable();
  isCapturing$ = this.isCapturing.asObservable();
  lastCaptureResult$ = this.lastCaptureResult.asObservable();
  deviceInfo$ = this.deviceInfo.asObservable();

  constructor(private http: HttpClient) {
    this.loadEnrolledFingerprints();
  }

  /**
   * Set the SecuGen WebAPI base URL
   */
  setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  /**
   * Set the license key for the domain
   */
  setLicenseKey(key: string): void {
    this.licenseKey = key;
  }

  /**
   * Get error message from error code
   */
  getErrorMessage(errorCode: number): string {
    return ERROR_CODES[errorCode] || `Unknown error (code: ${errorCode})`;
  }

  /**
   * Capture fingerprint using SGIFPCapture endpoint
   */
  capture(params: SGIFPCaptureParams = {}): Observable<SGIFPCaptureResponse> {
    this.isCapturing.next(true);

    const requestParams: SGIFPCaptureParams = {
      Timeout: 10000,
      Quality: 50,
      TemplateFormat: 'ISO',
      ImageWSQRate: 0.75,
      ...params
    };

    if (this.licenseKey) {
      requestParams.Licstr = this.licenseKey;
    }

    // Build URL-encoded form data
    const formData = new URLSearchParams();
    formData.append('Timeout', String(requestParams.Timeout));
    formData.append('Quality', String(requestParams.Quality));
    formData.append('licstr', requestParams.Licstr || '');
    formData.append('templateFormat', requestParams.TemplateFormat || 'ISO');
    formData.append('imageWSQRate', String(requestParams.ImageWSQRate));

    const url = `${this.baseUrl}/SGIFPCapture`;

    return this.http.post<SGIFPCaptureResponse>(url, formData.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }).pipe(
      tap(response => {
        this.isCapturing.next(false);
        this.lastCaptureResult.next(response);

        if (response.ErrorCode === 0 && response.Model && response.SerialNumber) {
          this.deviceInfo.next({
            model: response.Model,
            serial: response.SerialNumber
          });
        }
      }),
      catchError(error => {
        this.isCapturing.next(false);
        return this.handleError(error);
      })
    );
  }

  /**
   * Match two fingerprint templates using SGIMatchScore endpoint
   */
  matchScore(template1: string, template2: string, templateFormat: 'ISO' | 'ANSI' = 'ISO'): Observable<SGIMatchScoreResponse> {
    const params: SGIMatchScoreParams = {
      Template1: template1,
      Template2: template2,
      TemplateFormat: templateFormat
    };

    if (this.licenseKey) {
      params.Licstr = this.licenseKey;
    }

    // Build URL-encoded form data
    const formData = new URLSearchParams();
    formData.append('Template1', params.Template1);
    formData.append('Template2', params.Template2);
    formData.append('Licstr', params.Licstr || '');
    formData.append('TemplateFormat', params.TemplateFormat || 'ISO');

    const url = `${this.baseUrl}/SGIMatchScore`;

    return this.http.post<SGIMatchScoreResponse>(url, formData.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Verify a fingerprint against an enrolled template
   */
  verify(capturedTemplate: string, enrolledTemplate: string, threshold: number = 100): Observable<{ matched: boolean; score: number }> {
    return this.matchScore(capturedTemplate, enrolledTemplate).pipe(
      map(response => {
        if (response.ErrorCode !== 0) {
          throw new Error(this.getErrorMessage(response.ErrorCode));
        }
        const score = response.MatchingScore || 0;
        return {
          matched: score >= threshold,
          score
        };
      })
    );
  }

  /**
   * Identify a fingerprint against all enrolled fingerprints
   */
  identify(capturedTemplate: string, threshold: number = 100): Observable<{ matched: boolean; fingerprint?: EnrolledFingerprint; score: number }> {
    return new Observable(observer => {
      const enrolled = this.enrolledFingerprints.getValue();

      if (enrolled.length === 0) {
        observer.next({ matched: false, score: 0 });
        observer.complete();
        return;
      }

      let bestMatch: EnrolledFingerprint | undefined;
      let bestScore = 0;
      let completed = 0;

      enrolled.forEach(fp => {
        this.matchScore(capturedTemplate, fp.template).subscribe({
          next: (response) => {
            completed++;
            if (response.ErrorCode === 0 && response.MatchingScore !== undefined) {
              if (response.MatchingScore > bestScore) {
                bestScore = response.MatchingScore;
                bestMatch = fp;
              }
            }

            if (completed === enrolled.length) {
              observer.next({
                matched: bestScore >= threshold,
                fingerprint: bestScore >= threshold ? bestMatch : undefined,
                score: bestScore
              });
              observer.complete();
            }
          },
          error: (err) => {
            completed++;
            if (completed === enrolled.length) {
              observer.next({
                matched: bestScore >= threshold,
                fingerprint: bestScore >= threshold ? bestMatch : undefined,
                score: bestScore
              });
              observer.complete();
            }
          }
        });
      });
    });
  }

  /**
   * Enroll a new fingerprint
   */
  enrollFingerprint(name: string, captureResponse: SGIFPCaptureResponse): EnrolledFingerprint | null {
    if (captureResponse.ErrorCode !== 0 || !captureResponse.TemplateBase64) {
      return null;
    }

    const fingerprint: EnrolledFingerprint = {
      id: this.generateId(),
      name,
      template: captureResponse.TemplateBase64,
      timestamp: new Date(),
      imageData: captureResponse.BMPBase64,
      quality: captureResponse.ImageQuality,
      nfiq: captureResponse.NFIQ
    };

    const current = this.enrolledFingerprints.getValue();
    this.enrolledFingerprints.next([...current, fingerprint]);
    this.saveEnrolledFingerprints();

    return fingerprint;
  }

  /**
   * Remove an enrolled fingerprint
   */
  removeFingerprint(id: string): void {
    const current = this.enrolledFingerprints.getValue();
    this.enrolledFingerprints.next(current.filter(fp => fp.id !== id));
    this.saveEnrolledFingerprints();
  }

  /**
   * Clear all enrolled fingerprints
   */
  clearAllFingerprints(): void {
    this.enrolledFingerprints.next([]);
    this.saveEnrolledFingerprints();
  }

  /**
   * Get quality rating description based on NFIQ score
   */
  getNFIQDescription(nfiq: number): string {
    switch (nfiq) {
      case 1: return 'Excellent';
      case 2: return 'Very Good';
      case 3: return 'Good';
      case 4: return 'Fair';
      case 5: return 'Poor';
      default: return 'Unknown';
    }
  }

  /**
   * Get match confidence description based on score
   */
  getMatchConfidence(score: number): string {
    if (score >= 180) return 'Very High';
    if (score >= 150) return 'High';
    if (score >= 100) return 'Medium';
    if (score >= 50) return 'Low';
    return 'Very Low';
  }

  private generateId(): string {
    return `fp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private saveEnrolledFingerprints(): void {
    const data = this.enrolledFingerprints.getValue();
    localStorage.setItem('secugen_enrolled_fingerprints', JSON.stringify(data));
  }

  private loadEnrolledFingerprints(): void {
    const data = localStorage.getItem('secugen_enrolled_fingerprints');
    if (data) {
      try {
        const fingerprints = JSON.parse(data) as EnrolledFingerprint[];
        // Convert timestamp strings back to Date objects
        fingerprints.forEach(fp => fp.timestamp = new Date(fp.timestamp));
        this.enrolledFingerprints.next(fingerprints);
      } catch (e) {
        console.error('Failed to load enrolled fingerprints:', e);
      }
    }
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred while communicating with the SecuGen WebAPI service.';

    if (error.status === 0) {
      errorMessage = 'Cannot connect to SecuGen WebAPI service. Please ensure the SgiBioSrv service is running on your computer.';
    } else if (error.error && typeof error.error === 'object' && 'ErrorCode' in error.error) {
      const errorCode = error.error.ErrorCode as number;
      errorMessage = ERROR_CODES[errorCode] || `SecuGen error (code: ${errorCode})`;
    }

    return throwError(() => new Error(errorMessage));
  }
}

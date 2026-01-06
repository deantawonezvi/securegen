# SecuGen WebAPI Angular Application

A modern Angular 17+ application for integrating SecuGen fingerprint readers using the SecuGen WebAPI. This application provides fingerprint capture, enrollment, verification, and identification functionality.

## Features

- **Fingerprint Capture**: Capture single fingerprints with configurable settings
- **Enrollment**: Register and store fingerprint templates
- **Verification (1:1)**: Verify a fingerprint against a specific enrolled user
- **Identification (1:N)**: Search for a matching fingerprint among all enrolled users
- **Device Status**: Monitor the connection status of your SecuGen fingerprint reader
- **Template Format Support**: ISO and ANSI template formats
- **Quality Indicators**: NFIQ scores and image quality metrics

## Prerequisites

### Hardware
- SecuGen fingerprint reader (supported models):
  - Hamster Pro (HUPx)
  - Hamster Pro 10 (HU10)
  - Hamster Pro 20 (HU20, HU20-A, HU20-AP)
  - Hamster IV (HSDU04P)
  - Hamster Plus (HSDU03P)

### Software
- Windows 7 or later (32-bit or 64-bit)
- Node.js 18+ and npm
- SecuGen WebAPI Client (SgiBioSrv) installed and running
- SecuGen fingerprint device drivers installed

## Installation

### 1. Install SecuGen WebAPI Client

1. Go to https://webapi.secugen.com/
2. Download the appropriate WebAPI client (32-bit or 64-bit)
3. Run the installer and follow the prompts
4. Restart your computer after installation

### 2. Install Device Drivers

Either:
- Plug in the SecuGen fingerprint reader and let Windows Update install drivers automatically
- Or download and install the WBF driver from https://secugen.com/download

### 3. Install Application Dependencies

```bash
cd secugen-app
npm install
```

### 4. Run the Application

```bash
npm start
# or
ng serve
```

The application will be available at `http://localhost:4200`

## Usage

### Capture Page
Capture individual fingerprints and view the template data. You can configure:
- Template format (ISO/ANSI)
- Capture timeout
- Fake detection level

### Enroll Page
Register fingerprints with names/identifiers:
1. Capture a fingerprint
2. Enter a name for the fingerprint
3. Click "Enroll Fingerprint"

Enrolled fingerprints are stored in browser localStorage.

### Verify Page
Two verification modes:
- **1:N Identify**: Search all enrolled fingerprints for a match
- **1:1 Verify**: Match against a specific enrolled user

Adjust the match threshold (50-199) based on your security requirements:
- Higher values = stricter matching
- Lower values = more lenient matching

### Device Page
Monitor your fingerprint reader status:
- Connection status
- Device model and serial number
- Troubleshooting tips if disconnected

## API Reference

### SecugenService

The main service for interacting with the SecuGen WebAPI.

#### Methods

```typescript
// Capture a fingerprint
capture(params?: SGIFPCaptureParams): Observable<SGIFPCaptureResponse>

// Match two templates
matchScore(template1: string, template2: string, format?: 'ISO' | 'ANSI'): Observable<SGIMatchScoreResponse>

// Verify against a specific template
verify(capturedTemplate: string, enrolledTemplate: string, threshold?: number): Observable<{matched: boolean, score: number}>

// Identify among all enrolled fingerprints
identify(capturedTemplate: string, threshold?: number): Observable<{matched: boolean, fingerprint?: EnrolledFingerprint, score: number}>

// Enroll a new fingerprint
enrollFingerprint(name: string, captureResponse: SGIFPCaptureResponse): EnrolledFingerprint | null

// Remove an enrolled fingerprint
removeFingerprint(id: string): void
```

## Error Codes

| Code | Description |
|------|-------------|
| 0 | No error |
| 1 | Creation failed (reader not installed correctly) |
| 2 | Function failed (wrong reader type) |
| 54 | Timeout |
| 55 | Device not found |
| 101 | Very low minutiae count |
| 106 | Match failed |
| 10001 | License error |
| 10003 | License expired |

## Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── fingerprint-capture.component.ts  # Reusable capture component
│   │   ├── enrollment.component.ts           # Enrollment functionality
│   │   ├── verification.component.ts         # Verify/Identify functionality
│   │   └── device-status.component.ts        # Device monitoring
│   ├── pages/
│   │   └── capture.page.ts                   # Capture page wrapper
│   ├── services/
│   │   └── secugen.service.ts                # SecuGen WebAPI service
│   ├── app.component.ts                      # Main app with navigation
│   ├── app.routes.ts                         # Route configuration
│   └── app.config.ts                         # App configuration
├── styles.scss                               # Global styles
└── index.html                                # HTML entry point
```

## Building for Production

```bash
ng build --configuration production
```

Output will be in `dist/secugen-app/browser/`

## License

SecuGen WebAPI requires a license key for production use. Without a license, the service works for a 60-day trial period.

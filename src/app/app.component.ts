import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="app-container">
      <!-- Sidebar Navigation -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
            </svg>
          </div>
          <div class="brand">
            <h1>SecuGen</h1>
            <span>Fingerprint System</span>
          </div>
        </div>

        <nav class="nav-menu">
          <a routerLink="/capture" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
              <path fill-rule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clip-rule="evenodd" />
            </svg>
            <span>Capture</span>
          </a>
          
          <a routerLink="/enroll" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
            </svg>
            <span>Enroll</span>
          </a>
          
          <a routerLink="/verify" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <span>Verify</span>
          </a>
          
          <a routerLink="/device" routerLinkActive="active" class="nav-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2h-2.22l.123.489.804.321a.75.75 0 01-.187 1.365H6.483a.75.75 0 01-.187-1.365l.804-.321.123-.49H5a2 2 0 01-2-2V5zm3.5 1a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1zm4 0a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1z" clip-rule="evenodd" />
            </svg>
            <span>Device</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="version-info">
            <span>WebAPI SDK v1.1</span>
          </div>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="main-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }

    .app-container {
      display: flex;
      min-height: 100vh;
      background: #0a0a14;
    }

    .sidebar {
      width: 260px;
      background: linear-gradient(180deg, #12121f 0%, #0d0d17 100%);
      border-right: 1px solid #1e293b;
      display: flex;
      flex-direction: column;
      position: fixed;
      left: 0;
      top: 0;
      bottom: 0;
      z-index: 100;
    }

    .sidebar-header {
      padding: 28px 24px;
      display: flex;
      align-items: center;
      gap: 16px;
      border-bottom: 1px solid #1e293b;
    }

    .logo {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(59, 130, 246, 0.3);
    }

    .logo svg {
      width: 28px;
      height: 28px;
      color: white;
    }

    .brand h1 {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 700;
      color: #e2e8f0;
      margin: 0;
      letter-spacing: -0.025em;
    }

    .brand span {
      font-size: 0.75rem;
      color: #64748b;
      display: block;
      margin-top: 2px;
    }

    .nav-menu {
      flex: 1;
      padding: 20px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 18px;
      color: #94a3b8;
      text-decoration: none;
      border-radius: 12px;
      transition: all 0.2s ease;
      font-weight: 500;
    }

    .nav-item:hover {
      background: rgba(59, 130, 246, 0.1);
      color: #e2e8f0;
    }

    .nav-item.active {
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: white;
      box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
    }

    .nav-item svg {
      width: 22px;
      height: 22px;
      flex-shrink: 0;
    }

    .nav-item span {
      font-size: 0.9375rem;
    }

    .sidebar-footer {
      padding: 20px 24px;
      border-top: 1px solid #1e293b;
    }

    .version-info {
      text-align: center;
    }

    .version-info span {
      font-size: 0.75rem;
      color: #475569;
    }

    .main-content {
      flex: 1;
      margin-left: 260px;
      padding: 32px;
      min-height: 100vh;
      background: radial-gradient(ellipse at top, #0f172a 0%, #0a0a14 50%);
    }

    @media (max-width: 768px) {
      .sidebar {
        width: 80px;
      }

      .sidebar-header {
        padding: 20px 16px;
        justify-content: center;
      }

      .brand {
        display: none;
      }

      .nav-item span {
        display: none;
      }

      .nav-item {
        justify-content: center;
        padding: 14px;
      }

      .main-content {
        margin-left: 80px;
        padding: 20px;
      }

      .version-info span {
        display: none;
      }
    }
  `]
})
export class AppComponent {
  title = 'SecuGen Fingerprint System';
}

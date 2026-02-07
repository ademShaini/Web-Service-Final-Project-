import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  template: `
    <div class="layout">
      <nav class="sidebar" [class.collapsed]="isSidebarCollapsed">
        <div class="sidebar-header">
          <div class="brand" *ngIf="!isSidebarCollapsed">
            <span class="brand-name">Web Store</span>
          </div>
          <span class="brand-name-small" *ngIf="isSidebarCollapsed">WS</span>
          <button class="toggle-btn" (click)="toggleSidebar()">
            <span *ngIf="!isSidebarCollapsed">◄</span>
            <span *ngIf="isSidebarCollapsed">►</span>
          </button>
        </div>

        <div class="user-profile" *ngIf="!isSidebarCollapsed">
          <div class="user-avatar">{{ getUserInitials() }}</div>
          <div class="user-details">
            <div class="user-name">{{ currentUser?.username }}</div>
            <div class="user-role">{{ getRoleDisplay() }}</div>
          </div>
        </div>

        <div class="user-profile-collapsed" *ngIf="isSidebarCollapsed">
          <div class="user-avatar-small">{{ getUserInitials() }}</div>
        </div>

        <ul class="nav-menu">
          <li>
            <a routerLink="/dashboard" routerLinkActive="active">
              <span class="icon">■</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Dashboard</span>
            </a>
          </li>
          <li>
            <a routerLink="/products" routerLinkActive="active">
              <span class="icon">▣</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Products</span>
            </a>
          </li>
          <li *ngIf="authService.hasRole(['admin', 'advanced_user'])">
            <a routerLink="/orders" routerLinkActive="active">
              <span class="icon">☰</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Orders</span>
            </a>
          </li>
          <li *ngIf="authService.hasRole(['admin', 'advanced_user'])">
            <a routerLink="/clients" routerLinkActive="active">
              <span class="icon">◉</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Clients</span>
            </a>
          </li>
          <li *ngIf="authService.isAdmin">
            <a routerLink="/discounts" routerLinkActive="active">
              <span class="icon">%</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Discounts</span>
            </a>
          </li>
          <li *ngIf="authService.hasRole(['admin', 'advanced_user'])">
            <a routerLink="/reports" routerLinkActive="active">
              <span class="icon">▲</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Reports</span>
            </a>
          </li>
          <li *ngIf="authService.isAdmin">
            <a routerLink="/users" routerLinkActive="active">
              <span class="icon">◎</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Users</span>
            </a>
          </li>
          <li *ngIf="authService.isAdmin">
            <a routerLink="/reference-data" routerLinkActive="active">
              <span class="icon">⚙</span>
              <span class="text" *ngIf="!isSidebarCollapsed">Settings</span>
            </a>
          </li>
        </ul>

        <div class="sidebar-footer">
          <button class="logout-btn" (click)="logout()">
            <span class="icon">→</span>
            <span class="text" *ngIf="!isSidebarCollapsed">Logout</span>
          </button>
        </div>
      </nav>

      <div class="main-content">
        <header class="top-nav">
          <div class="breadcrumb">
            <span class="breadcrumb-item">{{ getBreadcrumb() }}</span>
          </div>
          <div class="header-actions">
            <div class="user-info">
              <span class="greeting">Welcome, <strong>{{ currentUser?.username }}</strong></span>
            </div>
          </div>
        </header>

        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .layout {
        display: flex;
        height: 100vh;
        overflow: hidden;
        background: #f7fafc;
      }

      .sidebar {
        width: 280px;
        background: linear-gradient(180deg, #16285aff 0%, #2d3748 100%);
        color: white;
        transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        box-shadow: 4px 0 24px rgba(0, 0, 0, 0.12);
        position: relative;
        z-index: 10;
      }

      .sidebar.collapsed {
        width: 80px;
      }

      .sidebar-header {
        padding: 24px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        min-height: 80px;
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .brand-name {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: -0.5px;
        color: white;
      }

      .brand-name-small {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: -0.5px;
        color: white;
      }

      .toggle-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .toggle-btn:hover {
        background: rgba(255, 255, 255, 0.2);
        transform: scale(1.05);
      }

      .user-profile {
        padding: 20px;
        background: rgba(255, 255, 255, 0.05);
        margin: 20px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .user-avatar {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: #5a6ec8ff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 18px;
        box-shadow: 0 4px 12px rgba(90, 110, 200, 0.4);
      }

      .user-profile-collapsed {
        padding: 20px;
        display: flex;
        justify-content: center;
      }

      .user-avatar-small {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: #5a6ec8ff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 16px;
        box-shadow: 0 4px 12px rgba(90, 110, 200, 0.4);
      }

      .user-details {
        flex: 1;
        overflow: hidden;
      }

      .user-name {
        font-weight: 600;
        font-size: 15px;
        margin-bottom: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .user-role {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.7);
        padding: 2px 8px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        display: inline-block;
      }

      .nav-menu {
        list-style: none;
        padding: 12px 16px;
        margin: 0;
        flex: 1;
        overflow-y: auto;
      }

      .nav-menu::-webkit-scrollbar {
        width: 6px;
      }

      .nav-menu::-webkit-scrollbar-track {
        background: transparent;
      }

      .nav-menu::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.2);
        border-radius: 3px;
      }

      .nav-menu li {
        margin-bottom: 4px;
      }

      .nav-menu li a {
        display: flex;
        align-items: center;
        padding: 14px 16px;
        color: rgba(255, 255, 255, 0.8);
        text-decoration: none;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        border-radius: 12px;
        position: relative;
        overflow: hidden;
      }

      .nav-menu li a:hover {
        color: white;
        background: rgba(255, 255, 255, 0.1);
        transform: translateX(4px);
      }

      .nav-menu li a.active {
        color: white;
        background: #5a6ec8ff;
        box-shadow: 0 4px 12px rgba(90, 110, 200, 0.3);
      }

      .nav-menu .icon {
        font-size: 20px;
        margin-right: 12px;
        min-width: 24px;
        text-align: center;
        position: relative;
        z-index: 1;
      }

      .nav-menu .text {
        position: relative;
        z-index: 1;
        font-weight: 500;
        font-size: 15px;
      }

      .collapsed .text {
        display: none;
      }

      .collapsed .icon {
        margin-right: 0;
      }

      .sidebar-footer {
        padding: 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }

      .logout-btn {
        width: 100%;
        display: flex;
        align-items: center;
        padding: 14px 16px;
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid rgba(239, 68, 68, 0.3);
        color: #fca5a5;
        border-radius: 12px;
        cursor: pointer;
        font-weight: 500;
        font-size: 15px;
        transition: all 0.2s;
      }

      .logout-btn:hover {
        background: rgba(239, 68, 68, 0.2);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
      }

      .logout-btn .icon {
        font-size: 20px;
        margin-right: 12px;
      }

      .collapsed .logout-btn .icon {
        margin-right: 0;
      }

      .main-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .top-nav {
        background: white;
        padding: 20px 32px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        display: flex;
        justify-content: space-between;
        align-items: center;
        min-height: 80px;
        border-bottom: 1px solid #e2e8f0;
      }

      .breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .breadcrumb-item {
        font-size: 24px;
        font-weight: 700;
        color: #1a202c;
        letter-spacing: -0.5px;
      }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 16px;
      }

      .greeting {
        color: #4a5568;
        font-size: 15px;
      }

      .greeting strong {
        color: #1a202c;
        font-weight: 600;
      }

      .content {
        flex: 1;
        overflow-y: auto;
        padding: 32px;
        background: #f7fafc;
      }

      .content::-webkit-scrollbar {
        width: 10px;
      }

      .content::-webkit-scrollbar-track {
        background: #f1f1f1;
      }

      .content::-webkit-scrollbar-thumb {
        background: #cbd5e0;
        border-radius: 5px;
      }

      .content::-webkit-scrollbar-thumb:hover {
        background: #a0aec0;
      }

      @media (max-width: 768px) {
        .sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          z-index: 100;
        }

        .sidebar.collapsed {
          transform: translateX(-100%);
        }

        .greeting {
          display: none;
        }
      }
    `,
  ],
})
export class LayoutComponent {
  authService = inject(AuthService);
  private router = inject(Router);

  isSidebarCollapsed = false;
  currentUser = this.authService.currentUserValue;

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  logout(): void {
    this.authService.logout();
  }

  getUserInitials(): string {
    if (!this.currentUser?.username) return '?';
    return this.currentUser.username.substring(0, 2).toUpperCase();
  }

  getRoleDisplay(): string {
    if (!this.currentUser?.role) return '';
    return this.currentUser.role.replace('_', ' ').toUpperCase();
  }

  getBreadcrumb(): string {
    const url = this.router.url;
    if (url.includes('dashboard')) return 'Dashboard';
    if (url.includes('products')) return 'Products';
    if (url.includes('orders')) return 'Orders';
    if (url.includes('clients')) return 'Clients';
    if (url.includes('discounts')) return 'Discounts';
    if (url.includes('reports')) return 'Reports';
    if (url.includes('users')) return 'Users';
    if (url.includes('reference-data')) return 'Settings';
    return 'Web Store';
  }
}
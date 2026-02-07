import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReportService } from '../../core/services/report.service';
import { AuthService } from '../../core/services/auth.service';
import { RevenueSummary } from '../../core/models/report.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard">
      <div class="welcome-banner">
        <div class="welcome-content">
          <h1 class="welcome-title">Welcome back, {{ authService.currentUserValue?.username }}!</h1>
          <p class="welcome-subtitle">Here's what's happening with your store today</p>
        </div>
      </div>

      <div class="stats-grid" *ngIf="revenueSummary">
        <div class="stat-card today">
          <div class="stat-header">
            <span class="stat-icon">$</span>
            <span class="stat-label">Today's Revenue</span>
          </div>
          <div class="stat-value">\${{ revenueSummary.today.revenue.toFixed(2) }}</div>
          <div class="stat-detail">{{ revenueSummary.today.orders }} orders</div>
        </div>

        <div class="stat-card month">
          <div class="stat-header">
            <span class="stat-icon">▣</span>
            <span class="stat-label">This Month</span>
          </div>
          <div class="stat-value">\${{ revenueSummary.this_month.revenue.toFixed(2) }}</div>
          <div class="stat-detail">{{ revenueSummary.this_month.orders }} orders</div>
        </div>

        <div class="stat-card year">
          <div class="stat-header">
            <span class="stat-icon">▲</span>
            <span class="stat-label">This Year</span>
          </div>
          <div class="stat-value">\${{ revenueSummary.this_year.revenue.toFixed(2) }}</div>
          <div class="stat-detail">{{ revenueSummary.this_year.orders }} orders</div>
        </div>

        <div class="stat-card total">
          <div class="stat-header">
            <span class="stat-icon">★</span>
            <span class="stat-label">All Time</span>
          </div>
          <div class="stat-value">\${{ revenueSummary.all_time.revenue.toFixed(2) }}</div>
          <div class="stat-detail">{{ revenueSummary.all_time.orders }} orders</div>
        </div>
      </div>

      <div class="dashboard-content">
        <div class="content-section quick-actions-section">
          <div class="section-header">
            <h2>Quick Actions</h2>
            <p class="section-subtitle">Perform common tasks quickly</p>
          </div>

          <div class="action-grid">
            <a routerLink="/products/create" class="action-card">
              <div class="action-icon add">+</div>
              <div class="action-content">
                <h3>Add Product</h3>
                <p>Create a new product listing</p>
              </div>
            </a>

            <a
              routerLink="/orders/create"
              class="action-card"
              *ngIf="authService.hasRole(['admin', 'advanced_user'])"
            >
              <div class="action-icon order">☰</div>
              <div class="action-content">
                <h3>Create Order</h3>
                <p>Process a new customer order</p>
              </div>
            </a>

            <a routerLink="/clients/create" class="action-card">
              <div class="action-icon client">◎</div>
              <div class="action-content">
                <h3>Add Client</h3>
                <p>Register a new client</p>
              </div>
            </a>

            <a
              routerLink="/reports"
              class="action-card"
              *ngIf="authService.hasRole(['admin', 'advanced_user'])"
            >
              <div class="action-icon report">▲</div>
              <div class="action-content">
                <h3>View Reports</h3>
                <p>Access analytics and insights</p>
              </div>
            </a>
          </div>
        </div>

        <div class="content-section order-status-section" *ngIf="revenueSummary">
          <div class="section-header">
            <h2>Order Status Overview</h2>
            <p class="section-subtitle">Current order distribution</p>
          </div>

          <div class="status-grid">
            <div
              class="status-card"
              *ngFor="let status of revenueSummary.order_status_breakdown"
              [ngClass]="'status-' + status.status"
            >
              <div class="status-name">{{ formatStatus(status.status) }}</div>
              <div class="status-count">{{ status.count }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .dashboard {
        max-width: 1400px;
        margin: 0 auto;
      }

      .welcome-banner {
        background: linear-gradient(135deg, #16285aff 0%, #75b4dfff 100%);
        border-radius: 12px;
        padding: 32px 40px;
        margin-bottom: 32px;
        color: white;
        box-shadow: 0 4px 20px rgba(22, 40, 90, 0.3);
      }

      .welcome-title {
        font-size: 28px;
        font-weight: 700;
        margin: 0 0 8px 0;
      }

      .welcome-subtitle {
        font-size: 16px;
        margin: 0;
        opacity: 0.9;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 24px;
        margin-bottom: 32px;
      }

      .stat-card {
        background: white;
        padding: 24px;
        border-radius: 12px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        border-left: 4px solid;
        transition: all 0.3s;
      }

      .stat-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
      }

      .stat-card.today {
        border-left-color: #5a6ec8ff;
      }

      .stat-card.month {
        border-left-color: #6f80d2ff;
      }

      .stat-card.year {
        border-left-color: #3498db;
      }

      .stat-card.total {
        border-left-color: #27ae60;
      }

      .stat-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
      }

      .stat-icon {
        font-size: 24px;
        font-weight: bold;
        color: #5a6ec8ff;
      }

      .stat-label {
        font-size: 14px;
        color: #718096;
        font-weight: 600;
        text-transform: uppercase;
      }

      .stat-value {
        font-size: 32px;
        font-weight: 700;
        color: #1a202c;
        margin-bottom: 8px;
      }

      .stat-detail {
        font-size: 14px;
        color: #718096;
      }

      .dashboard-content {
        display: grid;
        gap: 32px;
      }

      .content-section {
        background: white;
        border-radius: 12px;
        padding: 32px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      .section-header {
        margin-bottom: 24px;
      }

      .section-header h2 {
        font-size: 22px;
        color: #1a202c;
        margin: 0 0 8px 0;
        font-weight: 700;
      }

      .section-subtitle {
        color: #718096;
        font-size: 14px;
        margin: 0;
      }

      .action-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 20px;
      }

      .action-card {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 20px;
        background: #f7fafc;
        border-radius: 12px;
        text-decoration: none;
        transition: all 0.3s;
        border: 2px solid transparent;
      }

      .action-card:hover {
        background: white;
        border-color: #5a6ec8ff;
        transform: translateY(-2px);
        box-shadow: 0 4px 16px rgba(90, 110, 200, 0.2);
      }

      .action-icon {
        width: 56px;
        height: 56px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 28px;
        font-weight: bold;
        flex-shrink: 0;
        color: white;
      }

      .action-icon.add {
        background: #5a6ec8ff;
      }

      .action-icon.order {
        background: #6f80d2ff;
      }

      .action-icon.client {
        background: #3498db;
      }

      .action-icon.report {
        background: #27ae60;
      }

      .action-content {
        flex: 1;
      }

      .action-content h3 {
        margin: 0 0 4px 0;
        font-size: 16px;
        font-weight: 700;
        color: #1a202c;
      }

      .action-content p {
        margin: 0;
        font-size: 13px;
        color: #718096;
      }

      .status-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 16px;
      }

      .status-card {
        background: #f7fafc;
        border-radius: 12px;
        padding: 20px;
        text-align: center;
        transition: all 0.3s;
        border-left: 4px solid;
      }

      .status-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
      }

      .status-card.status-pending {
        border-left-color: #f39c12;
      }

      .status-card.status-confirmed {
        border-left-color: #3498db;
      }

      .status-card.status-processing {
        border-left-color: #9b59b6;
      }

      .status-card.status-shipped {
        border-left-color: #1abc9c;
      }

      .status-card.status-delivered {
        border-left-color: #27ae60;
      }

      .status-card.status-cancelled {
        border-left-color: #e74c3c;
      }

      .status-name {
        font-size: 13px;
        font-weight: 600;
        color: #4a5568;
        margin-bottom: 8px;
        text-transform: capitalize;
      }

      .status-count {
        font-size: 28px;
        font-weight: 700;
        color: #1a202c;
      }

      @media (max-width: 768px) {
        .welcome-banner {
          padding: 24px;
        }

        .welcome-title {
          font-size: 24px;
        }

        .stats-grid {
          grid-template-columns: 1fr;
        }

        .action-grid {
          grid-template-columns: 1fr;
        }

        .status-grid {
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        }
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  private reportService = inject(ReportService);
  authService = inject(AuthService);

  revenueSummary: RevenueSummary | null = null;

  ngOnInit(): void {
    this.loadRevenueSummary();
  }

  loadRevenueSummary(): void {
    if (this.authService.hasRole(['admin', 'advanced_user'])) {
      this.reportService.getRevenueSummary().subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.revenueSummary = response.data;
          }
        },
        error: (error) => console.error('Error loading revenue summary:', error),
      });
    }
  }

  formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }
}
/** API client for backend communication */
import type { Token, User, TranscriptionListResponse, TranscriptionText, ServiceStatus } from '../types';

const API_BASE = '/api';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('access_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('access_token', token);
    } else {
      localStorage.removeItem('access_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {};

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      this.setToken(null);
      window.location.href = '/login';
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // Auth
  async login(username: string, password: string): Promise<Token> {
    const token = await this.request<Token>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.setToken(token.access_token);
    return token;
  }

  async register(username: string, email: string, password: string, full_name?: string): Promise<User> {
    return this.request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, full_name }),
    });
  }

  async getMe(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  // Transcriptions
  async uploadFile(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    
    const headers: HeadersInit = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}/transcriptions/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async getTranscriptions(page = 1, perPage = 20, statusFilter?: string): Promise<TranscriptionListResponse> {
    let url = `/transcriptions/?page=${page}&per_page=${perPage}`;
    if (statusFilter) url += `&status=${statusFilter}`;
    return this.request<TranscriptionListResponse>(url);
  }

  async getTranscription(id: string): Promise<any> {
    return this.request<any>(`/transcriptions/${id}`);
  }

  async getTranscriptionText(id: string): Promise<TranscriptionText> {
    return this.request<TranscriptionText>(`/transcriptions/${id}/text`);
  }

  async deleteTranscription(id: string): Promise<void> {
    return this.request<void>(`/transcriptions/${id}`, { method: 'DELETE' });
  }

  // Status
  async getStatus(): Promise<ServiceStatus> {
    return this.request<ServiceStatus>('/status');
  }

  // Admin
  async getUsers(): Promise<User[]> {
    return this.request<User[]>('/users/');
  }

  async createUser(username: string, email: string, password: string, full_name?: string, is_admin = false): Promise<User> {
    return this.request<User>('/users/', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, full_name, is_admin }),
    });
  }

  async deleteUser(id: string): Promise<void> {
    return this.request<void>(`/users/${id}`, { method: 'DELETE' });
  }
}

export const api = new ApiClient();

/** API types */
export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface Transcription {
  id: string;
  filename: string;
  original_filename: string;
  file_size: number;
  duration: number | null;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  language: string | null;
  text: string | null;
  created_at: string;
  completed_at: string | null;
  error_message: string | null;
}

export interface TranscriptionListResponse {
  transcriptions: Transcription[];
  total: number;
  page: number;
  per_page: number;
}

export interface TranscriptionText {
  text: string;
  language: string;
  duration: number;
  segments: TranscriptionSegment[];
}

export interface TranscriptionSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

export interface ServiceStatus {
  status: string;
  model: string;
  device: string;
  compute_type: string;
  max_file_size_mb: number;
}

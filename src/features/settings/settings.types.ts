export interface SettingAdmin {
  id: string;
  full_name: string | null;
}

export type SettingGroup =
  | 'feature'
  | 'level_promotion'
  | 'level_demotion'
  | 'job_validation'
  | 'payout'
  | 'pricing'
  | 'schedule'
  | string;

export interface AdminSetting {
  key: string;
  group: SettingGroup;
  type?: 'number' | 'switch' | string;
  is_locked?: boolean;
  label: string;
  description: string;
  value: number;
  default_value: number;
  min: number;
  max: number;
  decimals: number;
  updated_at: string | null;
  updated_by: SettingAdmin | null;
}

export interface SettingsListResponse {
  data: AdminSetting[];
}

export interface SettingsUpdateItem {
  key: string;
  value: number;
}

export interface SettingsUpdatePayload {
  settings: SettingsUpdateItem[];
}

export interface SettingHistoryEntry {
  id: string;
  key: string;
  label: string;
  old_value: number;
  new_value: number;
  admin: SettingAdmin | null;
  created_at: string;
}

export interface SettingsHistoryResponse {
  data: SettingHistoryEntry[];
  metadata: {
    page: number;
    page_size: number;
    total: number;
  };
}

export type PackageSize = 'short' | 'standard' | 'extended';

export type ServicePriceType = 'package' | 'quote' | 'express';

export type CatalogChangeEntity = 'package' | 'service' | 'option';

export interface CatalogPackage {
  id: string;
  category_id: string;
  size: PackageSize;
  duration_minutes: number;
  floor_price: number;
  verified_min: number;
  verified_max: number;
  confirmed_max: number;
  expert_max: number;
  recommended_verified: number;
  recommended_confirmed: number;
  recommended_expert: number;
  is_active: boolean;
  updated_at: string;
}

export interface CreateCatalogPackagePayload {
  category_id: string;
  size: PackageSize;
  duration_minutes: number;
  floor_price: number;
  verified_min: number;
  verified_max: number;
  confirmed_max: number;
  expert_max: number;
  recommended_verified: number;
  recommended_confirmed: number;
  recommended_expert: number;
  is_active?: boolean;
}

export type UpdateCatalogPackagePayload = Partial<
  Omit<CreateCatalogPackagePayload, 'category_id' | 'size'>
>;

export interface ServiceTranslationFields {
  name?: string;
  quantity_unit?: string;
}

export interface ServiceTier {
  size: PackageSize;
  max_quantity: number;
}

export interface CatalogService {
  id: string;
  category_id: string;
  key: string;
  name: string;
  translations?: {
    fr?: ServiceTranslationFields;
    [lang: string]: ServiceTranslationFields | undefined;
  } | null;
  price_type: ServicePriceType;
  quantity_unit: string;
  description: string | null;
  tiers: ServiceTier[];
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

export interface CreateCatalogServicePayload {
  category_id: string;
  name: string;
  quantity_unit: string;
  tiers: ServiceTier[];
  key?: string;
  translations?: {
    fr?: ServiceTranslationFields;
  };
  price_type?: ServicePriceType;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export type UpdateCatalogServicePayload = Partial<
  Omit<CreateCatalogServicePayload, 'category_id'>
>;

export interface OptionTranslationFields {
  name?: string;
  unit?: string;
}

export interface CatalogOption {
  id: string;
  category_id: string;
  key: string;
  name: string;
  translations?: {
    fr?: OptionTranslationFields;
    [lang: string]: OptionTranslationFields | undefined;
  } | null;
  price: number;
  unit: string;
  duration_minutes: number;
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

export interface CreateCatalogOptionPayload {
  category_id: string;
  name: string;
  price: number;
  unit: string;
  duration_minutes?: number;
  key?: string;
  translations?: {
    fr?: OptionTranslationFields;
  };
  sort_order?: number;
  is_active?: boolean;
}

export type UpdateCatalogOptionPayload = Partial<
  Omit<CreateCatalogOptionPayload, 'category_id'>
>;

export interface CatalogChangeAdmin {
  id: string;
  full_name: string | null;
}

export interface CatalogChangeEntry {
  id: string;
  entity: CatalogChangeEntity;
  entity_id: string;
  action: 'create' | 'update' | string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  admin: CatalogChangeAdmin | null;
  created_at: string;
}

export interface CatalogChangesResponse {
  data: CatalogChangeEntry[];
  metadata: {
    page: number;
    page_size: number;
    total: number;
  };
}

export interface CatalogListFilter {
  categoryId?: string;
  isActive?: boolean;
}

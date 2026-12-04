/** Account status strings supported by the customer management API. */
export type CustomerStatus = 'active' | 'suspended' | 'ACTIVE' | 'SUSPENDED';

/** Saved service address associated with a customer profile. */
export interface ServiceLocation {
  id: string;
  kind?: string;
  type?: string;
  label?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

/** Core customer record returned by `/api/v1/admin/customers`. */
export interface Customer {
  id: string;
  phone: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  provider?: string | null;
  role: string;
  service_locations?: ServiceLocation[];
  status: CustomerStatus;
  created_at: string;
}

export interface CustomerPaginationMetadata {
  page: number;
  page_size: number;
  total: number;
}

export interface CustomerListResponse {
  data: Customer[];
  metadata: CustomerPaginationMetadata;
}

export interface CustomerDetailResponse {
  data: Customer;
}

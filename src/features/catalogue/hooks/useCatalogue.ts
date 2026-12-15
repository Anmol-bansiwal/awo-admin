import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogueApi } from '../catalogue.api';
import type {
  CatalogChangeEntity,
  CatalogListFilter,
  CreateCatalogOptionPayload,
  CreateCatalogPackagePayload,
  CreateCatalogServicePayload,
  UpdateCatalogOptionPayload,
  UpdateCatalogPackagePayload,
  UpdateCatalogServicePayload,
} from '../catalogue.types';

export const CATALOG_QUERY_KEY = ['catalog'];
export const CATALOG_PACKAGES_QUERY_KEY = [...CATALOG_QUERY_KEY, 'packages'];
export const CATALOG_SERVICES_QUERY_KEY = [...CATALOG_QUERY_KEY, 'services'];
export const CATALOG_OPTIONS_QUERY_KEY = [...CATALOG_QUERY_KEY, 'options'];
export const CATALOG_CHANGES_QUERY_KEY = [...CATALOG_QUERY_KEY, 'changes'];

export const useCatalogPackagesQuery = (filter?: CatalogListFilter, enabled = true) => {
  return useQuery({
    queryKey: [
      ...CATALOG_PACKAGES_QUERY_KEY,
      filter?.categoryId || 'all',
      filter?.isActive ?? 'all',
    ],
    queryFn: () => catalogueApi.getPackages(filter),
    enabled,
  });
};

export const useCreateCatalogPackageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCatalogPackagePayload) => catalogueApi.createPackage(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_PACKAGES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useUpdateCatalogPackageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCatalogPackagePayload }) =>
      catalogueApi.updatePackage(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_PACKAGES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useCatalogServicesQuery = (filter?: CatalogListFilter, enabled = true) => {
  return useQuery({
    queryKey: [
      ...CATALOG_SERVICES_QUERY_KEY,
      filter?.categoryId || 'all',
      filter?.isActive ?? 'all',
    ],
    queryFn: () => catalogueApi.getServices(filter),
    enabled,
  });
};

export const useCreateCatalogServiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCatalogServicePayload) => catalogueApi.createService(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_SERVICES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useUpdateCatalogServiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCatalogServicePayload }) =>
      catalogueApi.updateService(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_SERVICES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useCatalogOptionsQuery = (filter?: CatalogListFilter, enabled = true) => {
  return useQuery({
    queryKey: [
      ...CATALOG_OPTIONS_QUERY_KEY,
      filter?.categoryId || 'all',
      filter?.isActive ?? 'all',
    ],
    queryFn: () => catalogueApi.getOptions(filter),
    enabled,
  });
};

export const useCreateCatalogOptionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCatalogOptionPayload) => catalogueApi.createOption(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_OPTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useUpdateCatalogOptionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCatalogOptionPayload }) =>
      catalogueApi.updateOption(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CATALOG_OPTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: CATALOG_CHANGES_QUERY_KEY });
    },
  });
};

export const useCatalogChangesQuery = (
  entity?: CatalogChangeEntity,
  entityId?: string,
  page = 1,
  pageSize = 20,
  enabled = true
) => {
  return useQuery({
    queryKey: [
      ...CATALOG_CHANGES_QUERY_KEY,
      entity || 'all',
      entityId || 'all',
      page,
      pageSize,
    ],
    queryFn: () => catalogueApi.getChanges(entity, entityId, page, pageSize),
    enabled,
  });
};

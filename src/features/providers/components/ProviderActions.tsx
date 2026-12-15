import React from 'react';
import { Eye, CheckCircle2, Ban, FileCheck, TrendingUp, Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isProviderKycApproved, type Provider } from '../providers.types';
import { ActionMenu } from '../../../components/ActionMenu';

interface ProviderActionsProps {
  provider: Provider;
  onOpenSuspendModal: (provider: Provider) => void;
  onOpenReactivateModal: (provider: Provider) => void;
  onOpenKycModal?: (provider: Provider) => void;
  onOpenChangeLevelModal?: (provider: Provider) => void;
  onOpenClassificationModal?: (provider: Provider) => void;
  onViewDetails?: (provider: Provider) => void;
}

/** Row action menu for inspecting a provider, opening the KYC review modal, or toggling suspension. */
export const ProviderActions: React.FC<ProviderActionsProps> = ({
  provider,
  onOpenSuspendModal,
  onOpenReactivateModal,
  onOpenKycModal,
  onOpenChangeLevelModal,
  onOpenClassificationModal,
  onViewDetails,
}) => {
  const navigate = useNavigate();
  const normalizedStatus = (provider.status || '').toString().toUpperCase();
  const isApproved = normalizedStatus === 'ACTIVE';
  const isSuspended = normalizedStatus === 'SUSPENDED';
  const isKycApproved = isProviderKycApproved(provider);

  return (
    <ActionMenu
      title="More Provider Actions"
      items={[
        [
          {
            key: 'view_details',
            label: 'View Provider Details',
            icon: <Eye className="w-3.5 h-3.5 text-slate-400" />,
            onClick: () => {
              if (onViewDetails) {
                onViewDetails(provider);
              } else {
                navigate(`/providers/${provider.id}`);
              }
            },
          },
          ...(onOpenKycModal
            ? [
                {
                  key: 'check_kyc',
                  label: 'Verify KYC Documents',
                  icon: <FileCheck className="w-3.5 h-3.5 text-[#38B449]" />,
                  onClick: () => onOpenKycModal(provider),
                },
              ]
            : []),
          ...(onOpenChangeLevelModal && isKycApproved
            ? [
                {
                  key: 'change_level',
                  label: 'Change Level',
                  icon: <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />,
                  onClick: () => onOpenChangeLevelModal(provider),
                },
              ]
            : []),
          ...(onOpenClassificationModal && isKycApproved
            ? [
                {
                  key: 'edit_classification',
                  label: 'Edit Trade & Years',
                  icon: <Briefcase className="w-3.5 h-3.5 text-slate-500" />,
                  onClick: () => onOpenClassificationModal(provider),
                },
              ]
            : []),
        ],
        [
          ...(isApproved
            ? [
                {
                  key: 'suspend',
                  label: 'Suspend Provider',
                  icon: <Ban className="w-3.5 h-3.5 text-rose-500" />,
                  variant: 'danger' as const,
                  onClick: () => onOpenSuspendModal(provider),
                },
              ]
            : isSuspended
              ? [
                  {
                    key: 'reactivate',
                    label: 'Reactivate Provider',
                    icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#38B449]" />,
                    variant: 'success' as const,
                    onClick: () => onOpenReactivateModal(provider),
                  },
                ]
              : []),
        ],
      ]}
    />
  );
};

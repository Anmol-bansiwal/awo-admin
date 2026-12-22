import React from 'react';
import { Eye, CheckCircle2, Ban, FileCheck, TrendingUp, Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isProviderKycApproved, type Provider } from '../providers.types';
import { ActionMenu } from '../../../components/ActionMenu';
import { useTranslation } from '../../../i18n';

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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const normalizedStatus = (provider.status || '').toString().toUpperCase();
  const isApproved = normalizedStatus === 'ACTIVE';
  const isSuspended = normalizedStatus === 'SUSPENDED';
  const isKycApproved = isProviderKycApproved(provider);

  return (
    <ActionMenu
      title={t('providers.actions.menuTitle')}
      items={[
        [
          {
            key: 'view_details',
            label: t('providers.actions.viewDetails'),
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
                  label: t('providers.actions.verifyKyc'),
                  icon: <FileCheck className="w-3.5 h-3.5 text-[#38B449]" />,
                  onClick: () => onOpenKycModal(provider),
                },
              ]
            : []),
          ...(onOpenChangeLevelModal && isKycApproved
            ? [
                {
                  key: 'change_level',
                  label: t('providers.actions.changeLevel'),
                  icon: <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />,
                  onClick: () => onOpenChangeLevelModal(provider),
                },
              ]
            : []),
          ...(onOpenClassificationModal && isKycApproved
            ? [
                {
                  key: 'edit_classification',
                  label: t('providers.actions.editClassification'),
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
                  label: t('providers.actions.suspend'),
                  icon: <Ban className="w-3.5 h-3.5 text-rose-500" />,
                  variant: 'danger' as const,
                  onClick: () => onOpenSuspendModal(provider),
                },
              ]
            : isSuspended
              ? [
                  {
                    key: 'reactivate',
                    label: t('providers.actions.reactivate'),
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

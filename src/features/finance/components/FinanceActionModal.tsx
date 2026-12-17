import React, { useState } from 'react';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useFinanceMutation } from '../hooks/useFinance';

export interface FinanceActionField {
  name: string;
  label: string;
  type: 'textarea' | 'text' | 'select';
  placeholder?: string;
  options?: string[];
  maxLength?: number;
}

export interface FinanceAction {
  label: string;
  variant: 'danger' | 'success' | 'warning';
  description: React.ReactNode;
  fields?: FinanceActionField[];
  /** Returns the problem to show, or null. */
  validate?: (values: Record<string, string>) => string | null;
  run: (values: Record<string, string>) => Promise<unknown>;
  success: string;
}

interface FinanceActionModalProps {
  action: FinanceAction;
  onClose: () => void;
  onDone: (message: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38B449]/20 focus:border-[#38B449]';

/** Confirms an action on money, with the fields it needs. Mount it only while it is open. */
export const FinanceActionModal: React.FC<FinanceActionModalProps> = ({
  action,
  onClose,
  onDone,
}) => {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const mutation = useFinanceMutation();

  const handleConfirm = () => {
    const problem = action.validate?.(values) ?? null;
    setError(problem);
    if (problem) return;
    mutation.mutate(() => action.run(values), {
      onSuccess: () => onDone(action.success),
      onError: (err) => setError(err.message),
    });
  };

  return (
    <ConfirmModal
      isOpen
      title={action.label}
      confirmText={action.label}
      variant={action.variant}
      isLoading={mutation.isPending}
      onClose={() => !mutation.isPending && onClose()}
      onConfirm={handleConfirm}
      description={
        <div className="space-y-3">
          <div>{action.description}</div>
          {action.fields?.map((field) => {
            const props = {
              className: INPUT_CLASS,
              value: values[field.name] ?? '',
              onChange: (e: { target: { value: string } }) =>
                setValues((prev) => ({ ...prev, [field.name]: e.target.value })),
            };
            return (
              <label key={field.name} className="block space-y-1 font-semibold">
                <span>{field.label}</span>
                {field.type === 'select' ? (
                  <select {...props}>
                    <option value="">—</option>
                    {field.options?.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea {...props} rows={3} maxLength={field.maxLength} />
                ) : (
                  <input {...props} type="text" placeholder={field.placeholder} />
                )}
              </label>
            );
          })}
          {error && (
            <p role="alert" className="font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      }
    />
  );
};

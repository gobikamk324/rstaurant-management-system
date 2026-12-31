import { toast } from 'sonner';

const baseStyle = {
  background: '#0f2038',
  color: '#ffffff',
  border: '1px solid rgba(20, 184, 166, 0.4)',
  borderRadius: '12px',
};

export const notify = {
  success(title, description) {
    toast.success(title, {
      id: `success-${title}`,
      description,
      duration: 3500,
      style: { ...baseStyle, borderColor: 'rgba(16, 185, 129, 0.55)' },
    });
  },
  error(title, description) {
    toast.error(title, {
      id: `error-${title}`,
      description,
      duration: 4000,
      style: { ...baseStyle, borderColor: 'rgba(239, 68, 68, 0.55)' },
    });
  },
  warning(title, description) {
    toast.warning(title, {
      id: `warn-${title}`,
      description,
      duration: 3800,
      style: { ...baseStyle, borderColor: 'rgba(245, 158, 11, 0.55)' },
    });
  },
  info(title, description) {
    toast.info(title, {
      id: `info-${title}`,
      description,
      duration: 3500,
      style: { ...baseStyle, borderColor: 'rgba(45, 212, 191, 0.55)' },
    });
  },
};

export default notify;

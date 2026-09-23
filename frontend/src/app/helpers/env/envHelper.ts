/**
 * Vite inlines every VITE_ variable as a string, so `import.meta.env.VITE_SOMETHING` is "false",
 * not false - and "false" is truthy. Reading a flag through here is what makes
 * VITE_NOTIFICATIONS_ENABLED=false actually switch the feature off.
 */
const isEnabled = (value: unknown): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    return value.trim().toLowerCase() === 'true';
  }

  return false;
};

const asNumber = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const envHelper = {
  isEnabled,
  asNumber,
};

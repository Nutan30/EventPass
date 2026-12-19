export const formatMoney = (paise) => {
  if (paise == null) return 'Free';
  const inr = (paise / 100).toFixed(2);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(parseFloat(inr));
};
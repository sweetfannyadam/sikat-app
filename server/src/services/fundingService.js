export const calculateFundingRollup = (closings = []) => {
  const metrics = {
    GIRO_WHOLESALE: 0,
    GIRO_RETAIL: 0,
    TABUNGAN_WHOLESALE: 0,
    TABUNGAN_RETAIL: 0,
    DEPOSITO_WHOLESALE: 0,
    DEPOSITO_RETAIL: 0,
    CASA_WHOLESALE: 0,
    CASA_RETAIL: 0,
    DPK_WHOLESALE: 0,
    DPK_RETAIL: 0,
    MBANKING_UNIT: 0,
    KOPRA_UNIT: 0,
    QRIS_UNIT: 0,
    PAYROLL_UNIT: 0,
  };

  for (const item of closings) {
    const amount = Number(item.amount) || 0;
    const seg = item.clients?.segment || 'RETAIL'; // WHOLESALE atau RETAIL
    const prod = item.product_type;

    if (item.value_type === 'NOMINAL') {
      const key = `${prod}_${seg}`;
      if (metrics[key] !== undefined) {
        metrics[key] += amount;
      }
    } else if (item.value_type === 'UNIT') {
      const key = `${prod}_UNIT`;
      if (metrics[key] !== undefined) {
        metrics[key] += amount;
      }
    }
  }

  // Auto-rollup CASA & DPK
  metrics.CASA_WHOLESALE = metrics.GIRO_WHOLESALE + metrics.TABUNGAN_WHOLESALE;
  metrics.CASA_RETAIL = metrics.GIRO_RETAIL + metrics.TABUNGAN_RETAIL;
  metrics.DPK_WHOLESALE = metrics.CASA_WHOLESALE + metrics.DEPOSITO_WHOLESALE;
  metrics.DPK_RETAIL = metrics.CASA_RETAIL + metrics.DEPOSITO_RETAIL;

  return metrics;
};

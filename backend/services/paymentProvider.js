const providerNotConfigured = () => {
  const error = new Error("No payment provider is configured");
  error.code = "PAYMENT_PROVIDER_NOT_CONFIGURED";
  return error;
};

const createCheckoutSession = async () => {
  throw providerNotConfigured();
};

const refundPayment = async () => {
  throw providerNotConfigured();
};

module.exports = { createCheckoutSession, refundPayment };

const subscriptionTiers = [
  { key: "BASIC", min: 0, max: 199 },
  { key: "STANDARD", min: 200, max: 499 },
  { key: "PROFESSIONAL", min: 500, max: 1499 },
  { key: "PREMIUM", min: 1500, max: Infinity },
];

const getStudentTier = (studentCount) => {
  if (!Number.isInteger(studentCount) || studentCount < 0) return null;
  return subscriptionTiers.find((tier) => studentCount >= tier.min && studentCount <= tier.max) || null;
};

const getCapacityTier = (maxSeats) => {
  if (!Number.isInteger(maxSeats) || maxSeats < 1) return null;
  return subscriptionTiers.find((tier) => maxSeats >= Math.max(1, tier.min) && maxSeats <= tier.max) || null;
};

module.exports = { getStudentTier, getCapacityTier };

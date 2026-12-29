const prisma = require("../prisma");
const { auditedTransaction } = require("../utils/adminAudit");
const { createCheckoutSession, refundPayment } = require("../services/paymentProvider");
const { sendTriggeredTemplateEmail } = require("../services/emailService");
const { notifySuperAdmins } = require("../services/platformNotifications");


const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};

const text = (value) => typeof value === "string" && value.trim().length > 0;
const countActiveStudents = (database, organisationId) => database.organisationMembership.count({
  where: {
    organisationId,
    status: "ACTIVE",
    roleAssignments: { some: { role: "STUDENT" } },
  },
});
const planStatuses = ["ACTIVE", "INACTIVE"];
const subscriptionStatuses = ["PENDING", "ACTIVE", "EXPIRED", "CANCELLED", "SUSPENDED"];
const billingPeriods = ["MONTH", "QUARTER", "YEAR"];
const panelKeys = ["student", "learner", "teacher", "instructor", "organisation_admin"];
const planInclude = {
  courses: { include: { course: { select: { id: true, title: true, status: true } } } },
  _count: { select: { subscriptions: true } },
};

const normalizePlan = (body, { creating = false } = {}) => {
  const { name, customQuote = false } = body;
  const price = body.price == null || body.price === "" ? null : Number(body.price);
  const maxSeats = body.maxSeats == null || body.maxSeats === "" ? null : Number(body.maxSeats);
  const hasStorageLimit = Object.prototype.hasOwnProperty.call(body, "storageLimitGb");
  const storageLimitGb = body.storageLimitGb == null || body.storageLimitGb === "" ? null : Number(body.storageLimitGb);
  const status = body.status || "ACTIVE";
  const includedPanels = body.includedPanels;
  const features = body.features;
  const aiFeatures = body.aiFeatures || [];
  if (!text(name)) return { error: "Plan name is required" };
  if (!text(body.description)) return { error: "Plan description is required" };
  if (typeof customQuote !== "boolean") return { error: "customQuote must be a boolean" };
  if (customQuote && price !== null) return { error: "Custom quote plans cannot have a fixed price" };
  if (!customQuote && (!Number.isFinite(price) || price <= 0)) return { error: "A positive price is required" };
  if (maxSeats === null || !Number.isInteger(maxSeats) || maxSeats < 1) return { error: "maxSeats must be a finite positive whole number" };
  if (creating && !hasStorageLimit) return { error: "storageLimitGb is required" };
  if (hasStorageLimit && (!Number.isInteger(storageLimitGb) || storageLimitGb < 1)) {
    return { error: "storageLimitGb must be a positive whole number" };
  }
  if (!planStatuses.includes(status)) return { error: "Invalid plan status" };
  if (!Array.isArray(includedPanels) || includedPanels.some((item) => typeof item !== "string" || !item.trim())) {
    return { error: "includedPanels must be an array of non-empty strings" };
  }
  if (includedPanels.some((item) => !panelKeys.includes(item.trim()))) {
    return { error: "includedPanels contains an unsupported panel entitlement" };
  }
  if (!Array.isArray(features) || features.some((item) => typeof item !== "string" || !item.trim())) {
    return { error: "features must be an array of non-empty strings" };
  }
  if (!Array.isArray(aiFeatures) || aiFeatures.some((item) => typeof item !== "string" || !item.trim())) {
    return { error: "aiFeatures must be an array of non-empty strings" };
  }
  const billingPeriod = body.billingPeriod || "YEAR";
  if (!billingPeriods.includes(billingPeriod)) return { error: "Invalid billingPeriod" };
  return {
    data: {
      name: name.trim(),
      description: text(body.description) ? body.description.trim() : null,
      price,
      currency: text(body.currency) ? body.currency.trim().toUpperCase() : "INR",
      billingPeriod,
      customQuote,
      maxSeats,
      status,
      includedPanels: [...new Set(includedPanels.map((item) => item.trim()))],
      features: [...new Set(features.map((item) => item.trim()))],
      aiFeatures: [...new Set(aiFeatures.map((item) => item.trim()))],
      aiEnabled: body.aiEnabled === true || aiFeatures.length > 0,
      ...(hasStorageLimit ? { storageLimitGb } : {}),
    },
  };
};

const toPublicPlan = (plan) => ({
  id: plan.id,
  name: plan.name,
  description: plan.description,
  price: plan.customQuote ? null : plan.price === null ? null : Number(plan.price),
  currency: plan.currency,
  billingPeriod: plan.billingPeriod,
  customQuote: plan.customQuote,
  maxSeats: plan.maxSeats,
  storageLimitGb: plan.storageLimitGb,
  includedPanels: plan.includedPanels,
  features: plan.features,
  aiFeatures: plan.aiFeatures,
  aiEnabled: plan.aiEnabled,
  courses: (plan.courses || [])
    .filter((item) => item.course?.status === "PUBLISHED")
    .map((item) => ({ id: item.course.id, title: item.course.title })),
});

// Public, read-only catalogue for the landing page. Only ACTIVE plans are
// exposed and internal/admin fields (status, counters, timestamps) are stripped.
const listPublicPlans = async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { status: "ACTIVE" },
      include: {
        courses: {
          where: { course: { status: "PUBLISHED" } },
          include: { course: { select: { id: true, title: true, status: true } } },
        },
      },
      orderBy: [{ price: "asc" }, { name: "asc" }],
    });
    return res.json({ plans: plans.map(toPublicPlan) });
  } catch (error) {
    return fail(res, error, "Failed to fetch subscription plans");
  }
};

const listPlans = async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      include: planInclude,
      orderBy: { createdAt: "desc" },
    });
    return res.json({ plans });
  } catch (error) {
    return fail(res, error, "Failed to fetch subscription plans");
  }
};

const createPlan = async (req, res) => {
  const normalized = normalizePlan(req.body || {}, { creating: true });
  if (normalized.error) return res.status(400).json({ message: normalized.error });
  const courseIds = req.body.courseIds === undefined ? [] : req.body.courseIds;
  if (!Array.isArray(courseIds) || courseIds.some((id) => !text(id))) {
    return res.status(400).json({ message: "courseIds must be an array of course IDs when provided" });
  }
  try {
    const courseCount = await prisma.course.count({
      where: { id: { in: [...new Set(courseIds)] }, status: "PUBLISHED" },
    });
    if (courseCount !== new Set(courseIds).size) {
      return res.status(400).json({ message: "Every included course must exist and be published" });
    }
    const plan = await auditedTransaction(req, "SUBSCRIPTION_PLAN_CREATED", "SubscriptionPlan", async (tx) => {
      const created = await tx.subscriptionPlan.create({
        data: {
          ...normalized.data,
          ...(courseIds.length ? {
            courses: {
              create: [...new Set(courseIds)].map((courseId) => ({ course: { connect: { id: courseId } } })),
            },
          } : {}),
        },
        include: planInclude,
      });
      return { result: created, after: { name: created.name, price: created.price?.toString() || null } };
    });
    return res.status(201).json({ message: "Organisation plan created", plan });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ message: "A plan with this name already exists" });
    return fail(res, error, "Failed to create subscription plan");
  }
};

const updatePlan = async (req, res) => {
  const normalized = normalizePlan(req.body || {});
  if (normalized.error) return res.status(400).json({ message: normalized.error });
  const courseIds = req.body.courseIds;
  if (courseIds !== undefined && (!Array.isArray(courseIds) || courseIds.some((id) => !text(id)))) {
    return res.status(400).json({ message: "courseIds must be an array of course IDs when provided" });
  }
  const status = normalized.data.status;
  try {
    const plan = await auditedTransaction(req, "SUBSCRIPTION_PLAN_UPDATED", "SubscriptionPlan", async (tx) => {
      const before = await tx.subscriptionPlan.findUnique({
        where: { id: req.params.id },
        include: {
          subscriptions: { where: { status: "ACTIVE" }, select: { id: true } },
          courses: { select: { courseId: true } },
        },
      });
      if (!before) {
        const error = new Error("Plan not found");
        error.code = "P2025";
        throw error;
      }
      const changedEntitlements = (
        before.maxSeats !== normalized.data.maxSeats
        || (normalized.data.storageLimitGb !== undefined && before.storageLimitGb !== normalized.data.storageLimitGb)
        || JSON.stringify(before.includedPanels) !== JSON.stringify(normalized.data.includedPanels)
        || JSON.stringify(before.features) !== JSON.stringify(normalized.data.features)
        || JSON.stringify(before.aiFeatures) !== JSON.stringify(normalized.data.aiFeatures)
        || before.aiEnabled !== normalized.data.aiEnabled
        || (courseIds !== undefined
          && JSON.stringify(before.courses.map((item) => item.courseId).sort()) !== JSON.stringify([...new Set(courseIds)].sort()))
      );
      if (before.subscriptions.length && (
        changedEntitlements || (before.status === "ACTIVE" && status === "INACTIVE")
      )) {
        const error = new Error("Entitlements for a plan with active subscriptions cannot be changed; create a new plan instead");
        error.code = "ACTIVE_PLAN_ENTITLEMENTS";
        throw error;
      }
      if (courseIds !== undefined) {
        const courseCount = await tx.course.count({
          where: { id: { in: [...new Set(courseIds)] }, status: "PUBLISHED" },
        });
        if (courseCount !== new Set(courseIds).size) {
          const error = new Error("Every included course must exist and be published");
          error.code = "INVALID_COURSES";
          throw error;
        }
        await tx.subscriptionPlanCourse.deleteMany({ where: { planId: req.params.id } });
      }
      const data = { ...normalized.data };
      if (courseIds !== undefined) {
        data.courses = {
          create: [...new Set(courseIds)].map((courseId) => ({ course: { connect: { id: courseId } } })),
        };
      }
      const updated = await tx.subscriptionPlan.update({
        where: { id: req.params.id },
        data,
        include: planInclude,
      });
      return { result: updated, before: { name: before.name, status: before.status }, after: { name: updated.name, status } };
    });
    return res.json({ message: "Organisation plan updated", plan });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Plan not found" });
    if (error.code === "P2002") return res.status(409).json({ message: "A plan with this name already exists" });
    if (error.code === "ACTIVE_PLAN_ENTITLEMENTS") return res.status(409).json({ message: error.message });
    if (error.code === "INVALID_COURSES") return res.status(400).json({ message: error.message });
    return fail(res, error, "Failed to update subscription plan");
  }
};

const listSubscriptions = async (req, res) => {
  try {
    const subscriptions = await prisma.organisationSubscription.findMany({
      include: {
        organisation: { select: { id: true, name: true, email: true } },
        plan: { include: { courses: { include: { course: { select: { id: true, title: true } } } } } },
        pendingPlan: { select: { id: true, name: true, price: true } },
        payments: { select: { id: true, amount: true, status: true, createdAt: true } },
        history: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ subscriptions });
  } catch (error) {
    return fail(res, error, "Failed to fetch subscriptions");
  }
};

const createSubscription = async (req, res) => {
  const { organisationId, planId, startsAt, endsAt } = req.body || {};
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const seatsAllocated = req.body.seatsAllocated == null ? null : Number(req.body.seatsAllocated);
  if (!text(organisationId) || !text(planId) || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return res.status(400).json({ message: "Valid organisationId, planId, startsAt and endsAt are required" });
  }
  if (!Number.isInteger(seatsAllocated) || seatsAllocated < 1) {
    return res.status(400).json({ message: "A finite positive seatsAllocated value is required" });
  }
  try {
    const [organisation, plan] = await Promise.all([
      prisma.organisation.findUnique({ where: { id: organisationId.trim() }, select: { id: true } }),
      prisma.subscriptionPlan.findUnique({ where: { id: planId.trim() } }),
    ]);
    if (!organisation) return res.status(404).json({ message: "Organisation not found" });
    if (!plan || plan.status !== "ACTIVE") return res.status(400).json({ message: "An active organisation plan is required" });
    if (!Number.isInteger(plan.maxSeats) || plan.maxSeats < 1
  || !Number.isInteger(plan.storageLimitGb) || plan.storageLimitGb < 1) {
  return res.status(400).json({
    message: "Update the plan with a valid capacity and storage allowance before assigning it",
  });
}
    if (seatsAllocated > plan.maxSeats) {
      return res.status(400).json({ message: "seatsAllocated exceeds the plan limit" });
    }
    const activeStudentCount = await countActiveStudents(prisma, organisation.id);

if (plan.maxSeats < activeStudentCount) {
  return res.status(400).json({
    message: `This plan supports ${plan.maxSeats} students, but the organisation has ${activeStudentCount} active students`,
  });
}

if (seatsAllocated < activeStudentCount) {
      return res.status(400).json({ message: "Allocated seats cannot be below the organisation's active student count" });
    }
    const subscription = await auditedTransaction(req, "ORGANISATION_SUBSCRIPTION_CREATED", "OrganisationSubscription", async (tx) => {
      const created = await tx.organisationSubscription.create({
        data: {
          organisationId: organisation.id,
          planId: plan.id,
          startsAt: start,
          endsAt: end,
          seatsAllocated,
          status: "PENDING",
          history: { create: { status: "PENDING", changedById: req.user.userId, note: "Awaiting verified payment" } },
        },
        include: { organisation: true, plan: { include: { courses: { include: { course: true } } } } },
      });
      return { result: created, organisationId: organisation.id, after: { status: "PENDING", planId: plan.id } };
    });
    await notifySuperAdmins({
      title: "New organisation subscription",
      message: `A subscription for ${subscription.organisation?.name || "an organisation"} on the ${subscription.plan?.name || "selected"} plan was created and is pending verified payment.`,
      category: "SUBSCRIPTION",
      organisationId: subscription.organisationId,
    });

    return res.status(201).json({ message: "Subscription created pending verified payment", subscription });
  } catch (error) {
    return fail(res, error, "Failed to create subscription");
  }
};

const updateSubscription = async (req, res) => {
  const { status, endsAt, seatsAllocated, planId } = req.body || {};
  const complimentary = req.body.complimentary === true;
  const reason = text(req.body.reason) ? req.body.reason.trim() : null;
  const upgradePaymentId = text(req.body.upgradePaymentId) ? req.body.upgradePaymentId.trim() : null;
  const agreedUpgradeAmount = req.body.upgradePaymentAmount == null || req.body.upgradePaymentAmount === ""
    ? null
    : Number(req.body.upgradePaymentAmount);
  if (agreedUpgradeAmount !== null && (!Number.isFinite(agreedUpgradeAmount) || agreedUpgradeAmount <= 0)) {
    return res.status(400).json({ message: "upgradePaymentAmount must be a positive number" });
  }
  const nextPlanId = planId === undefined ? undefined : (text(planId) ? planId.trim() : null);
  if (planId !== undefined && nextPlanId === null) {
    return res.status(400).json({ message: "planId must be a valid plan identifier" });
  }
  if (complimentary && !reason) {
    return res.status(400).json({ message: "A reason is required for a complimentary plan change" });
  }
  if (status !== undefined && !subscriptionStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid subscription status" });
  }
  const parsedEnd = endsAt === undefined ? undefined : new Date(endsAt);
  if (parsedEnd && Number.isNaN(parsedEnd.getTime())) return res.status(400).json({ message: "endsAt must be a valid date" });
  if (seatsAllocated !== undefined && (!Number.isInteger(Number(seatsAllocated)) || Number(seatsAllocated) < 1)) {
    return res.status(400).json({ message: "seatsAllocated must be a finite positive whole number" });
  }
  try {
    let previousSubscription = null;
    let planChangeNotice = null;
    const subscription = await auditedTransaction(req, "ORGANISATION_SUBSCRIPTION_UPDATED", "OrganisationSubscription", async (tx) => {
      const before = await tx.organisationSubscription.findUnique({
        where: { id: req.params.id },
        include: {
          plan: true,
          organisation: { select: { status: true, name: true, email: true } },
          payments: { where: { status: "SUCCEEDED", type: "ORGANISATION_SUBSCRIPTION" }, select: { id: true, amount: true } },
        },
      });
      if (!before) {
        const error = new Error("Subscription not found");
        error.code = "P2025";
        throw error;
      }
      previousSubscription = {
        status: before.status,
        endsAt: before.endsAt,
        organisation: before.organisation,
        plan: before.plan,
      };
      if (status === "ACTIVE" && before.payments.length === 0) {
        const error = new Error("A subscription can only be activated after a payment is verified by the configured provider");
        error.code = "PAYMENT_REQUIRED";
        throw error;
      }
      if (status === "ACTIVE" && (
        before.startsAt > new Date()
        || (parsedEnd ? parsedEnd <= new Date() : before.endsAt <= new Date())
      )) {
        const error = new Error("An active subscription must have a current start and future end date");
        error.code = "INVALID_ACTIVE_DATES";
        throw error;
      }
      if (status === "ACTIVE" && before.organisation.status !== "ACTIVE") {
        const error = new Error("The organisation must be active before its subscription can be activated");
        error.code = "INACTIVE_ORGANISATION";
        throw error;
      }
      const nextSeats = seatsAllocated === undefined ? before.seatsAllocated : seatsAllocated === null ? null : Number(seatsAllocated);

      const priceOf = (plan) => {
        const value = plan?.price;
        return value === null || value === undefined ? null : Number(value);
      };
      // A plan change needs payment/complimentary authorization unless it is
      // provably not costlier (both prices known and new <= old). Uncomparable
      // prices (custom quotes) always require authorization.
      const requiresUpgradeAuth = (nextPlan, currentPlan) => {
        const oldPrice = priceOf(currentPlan);
        const newPrice = priceOf(nextPlan);
        return !(oldPrice !== null && newPrice !== null && newPrice <= oldPrice);
      };
      const resolveAmountDue = (nextPlan) => {
        const oldPrice = priceOf(before.plan);
        const newPrice = priceOf(nextPlan);
        if (oldPrice !== null && newPrice !== null) return Math.max(0, newPrice - oldPrice);
        if (agreedUpgradeAmount !== null) return agreedUpgradeAmount;
        return newPrice;
      };
      const authorizePlanChange = async (nextPlan) => {
        const amountDue = resolveAmountDue(nextPlan);
        if (complimentary) {
          return { complimentary: true, reason, paymentId: null, amountDue };
        }
        if (!upgradePaymentId) {
          const error = new Error("Costlier plan changes require a verified upgrade payment or complimentary authorization with a reason");
          error.code = "UPGRADE_PAYMENT_REQUIRED";
          throw error;
        }
        const payment = await tx.paymentTransaction.findUnique({ where: { id: upgradePaymentId } });
        const paymentUsable = payment
          && payment.status === "SUCCEEDED"
          && payment.type === "ORGANISATION_SUBSCRIPTION"
          && payment.subscriptionId === before.id
          && amountDue !== null
          && Number(payment.amount) >= amountDue;
        if (!paymentUsable) {
          const error = new Error("A verified subscription payment covering the agreed upgrade amount is required");
          error.code = "UPGRADE_PAYMENT_REQUIRED";
          throw error;
        }
        const consumed = await tx.auditLog.findFirst({
          where: { action: "SUBSCRIPTION_PLAN_UPGRADED", resourceId: payment.id },
          select: { id: true },
        });
        if (consumed) {
          const error = new Error("This payment has already been applied to a plan upgrade");
          error.code = "PAYMENT_ALREADY_APPLIED";
          throw error;
        }
        return { complimentary: false, reason: null, paymentId: payment.id, amountDue };
      };
      const loadActivePlan = async (id) => {
        const plan = await tx.subscriptionPlan.findUnique({ where: { id } });
        if (!plan || plan.status !== "ACTIVE") {
          const error = new Error("An active organisation plan is required");
          error.code = "INVALID_PLAN";
          throw error;
        }
        return plan;
      };

      // Billing-period boundaries: activation starts a paid period, and
      // extending endsAt on an ACTIVE subscription is the renewal event.
      const isActivation = status === "ACTIVE" && before.status !== "ACTIVE";
      const isRenewal = before.status === "ACTIVE"
        && parsedEnd !== undefined
        && parsedEnd.getTime() > new Date(before.endsAt).getTime();

      const data = {};
      if (status !== undefined) data.status = status;
      if (parsedEnd !== undefined) data.endsAt = parsedEnd;
      if (seatsAllocated !== undefined) data.seatsAllocated = nextSeats;

      let effectivePlan = before.plan;
      let scheduledPlanId = before.pendingPlanId ?? null;
      let pendingPlanUpdate;
      let planNote = null;
      let upgradeAudit = null;
      const explicitPlanChange = nextPlanId !== undefined && nextPlanId !== before.planId;

      if (isActivation || isRenewal) {
        // A new billing period begins: an explicit plan choice wins, otherwise a
        // previously scheduled downgrade takes effect now.
        if (explicitPlanChange) {
          effectivePlan = await loadActivePlan(nextPlanId);
          data.planId = effectivePlan.id;
          scheduledPlanId = null;
          planNote = `Plan changed to ${effectivePlan.name} at renewal`;
        } else if (scheduledPlanId && nextPlanId === undefined) {
          effectivePlan = await loadActivePlan(scheduledPlanId);
          data.planId = effectivePlan.id;
          scheduledPlanId = null;
          planNote = `Scheduled plan change to ${effectivePlan.name} applied at renewal`;
        }
        pendingPlanUpdate = scheduledPlanId;

        // Costlier plans can never take effect at a period boundary without a
        // verified upgrade payment or an authorised complimentary change.
        if (data.planId !== undefined && data.planId !== before.planId
          && requiresUpgradeAuth(effectivePlan, before.plan)) {
          upgradeAudit = await authorizePlanChange(effectivePlan);
          if (upgradeAudit) planNote = `${planNote} (${upgradeAudit.complimentary ? "complimentary" : "paid upgrade"})`;
        }
      } else if (explicitPlanChange) {
        const nextPlan = await loadActivePlan(nextPlanId);
        if (before.status === "ACTIVE") {
          const oldPrice = priceOf(before.plan);
          const newPrice = priceOf(nextPlan);
          const isDowngrade = oldPrice !== null && newPrice !== null && newPrice < oldPrice;

          if (isDowngrade) {
            // Downgrades never apply mid-period: schedule for the next renewal
            // and keep the current plan and entitlements until then.
            scheduledPlanId = nextPlan.id;
            pendingPlanUpdate = nextPlan.id;
            planNote = `Downgrade to ${nextPlan.name} scheduled for next renewal`;
            planChangeNotice = { trigger: "ORGANISATION_SUBSCRIPTION_DOWNGRADE_SCHEDULED", planName: nextPlan.name };
            effectivePlan = before.plan;

            const activeStudentCount = await countActiveStudents(tx, before.organisationId);
            if (nextPlan.maxSeats !== null && nextSeats !== null && nextSeats > nextPlan.maxSeats) {
              const error = new Error("seatsAllocated exceeds the scheduled plan limit; reduce seats before scheduling the downgrade");
              error.code = "SEAT_LIMIT";
              throw error;
            }
            if (nextPlan.maxSeats !== null && activeStudentCount > nextPlan.maxSeats) {
              const error = new Error("The scheduled plan cannot support the organisation's active student count");
              error.code = "STUDENT_CAPACITY";
              throw error;
            }
          } else {
            // Upgrade, lateral or uncomparable change during an active paid
            // period requires a verified upgrade payment or complimentary auth.
            upgradeAudit = await authorizePlanChange(nextPlan);

            effectivePlan = nextPlan;
            data.planId = nextPlan.id;
            scheduledPlanId = null;
            pendingPlanUpdate = null;
            planNote = `Plan upgraded to ${nextPlan.name}`;
            planChangeNotice = { trigger: "ORGANISATION_SUBSCRIPTION_UPGRADED", planName: nextPlan.name };
          }
        } else {
          // No active paid period (PENDING/EXPIRED/etc.): plan changes are free.
          effectivePlan = nextPlan;
          data.planId = nextPlan.id;
          scheduledPlanId = null;
          pendingPlanUpdate = null;
          planNote = `Plan changed to ${nextPlan.name}`;
        }
      } else if (nextPlanId !== undefined && scheduledPlanId) {
        // Re-selecting the current plan cancels a scheduled downgrade.
        scheduledPlanId = null;
        pendingPlanUpdate = null;
        planNote = "Scheduled plan change cancelled";
      }

      if (pendingPlanUpdate !== undefined) data.pendingPlanId = pendingPlanUpdate;

      // Activation must be covered by verified payments matching the effective
      // plan's price, so a cheaper plan's payment cannot activate a costlier
      // one — unless the change was explicitly authorised as complimentary.
      if (isActivation && upgradeAudit?.complimentary !== true) {
        const requiredPrice = priceOf(effectivePlan);
        if (requiredPrice !== null) {
          const totalPaid = before.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
          if (totalPaid < requiredPrice) {
            const error = new Error("Verified subscription payments do not cover the plan price");
            error.code = "PAYMENT_REQUIRED";
            throw error;
          }
        }
      }

      const activeStudentCount = await countActiveStudents(tx, before.organisationId);
      const effectiveSeatLimit = nextSeats ?? effectivePlan.maxSeats;
      if (effectiveSeatLimit !== null && activeStudentCount > effectiveSeatLimit) {
        const error = new Error("Allocated seats cannot be below the organisation's active student count");
        error.code = "STUDENT_CAPACITY";
        throw error;
      }
      if (effectivePlan.maxSeats !== null && nextSeats !== null && nextSeats > effectivePlan.maxSeats) {
        const error = new Error("seatsAllocated exceeds the plan limit");
        error.code = "SEAT_LIMIT";
        throw error;
      }

      const updated = await tx.organisationSubscription.update({ where: { id: req.params.id }, data });
      if ((status && status !== before.status) || planNote) {
        await tx.subscriptionStatusHistory.create({
          data: {
            subscriptionId: updated.id,
            status: updated.status,
            changedById: req.user.userId,
            note: text(req.body.note) ? req.body.note.trim() : planNote,
          },
        });
      }
      if (upgradeAudit) {
        await tx.auditLog.create({
          data: {
            actorId: req.user.userId,
            action: "SUBSCRIPTION_PLAN_UPGRADED",
            resourceType: "OrganisationSubscription",
            resourceId: upgradeAudit.paymentId || before.id,
            organisationId: before.organisationId,
            after: {
              subscriptionId: before.id,
              fromPlanId: before.planId,
              toPlanId: effectivePlan.id,
              toPlanName: effectivePlan.name,
              complimentary: upgradeAudit.complimentary === true,
              reason: upgradeAudit.reason || null,
              paymentId: upgradeAudit.paymentId || null,
              amountDue: upgradeAudit.amountDue ?? null,
            },
            ipAddress: req.ip,
          },
        });
      }
      return {
        result: updated,
        organisationId: before.organisationId,
        before: { status: before.status, endsAt: before.endsAt.toISOString(), seatsAllocated: before.seatsAllocated, planId: before.planId, pendingPlanId: before.pendingPlanId ?? null },
        after: {
          status: updated.status,
          endsAt: updated.endsAt ? new Date(updated.endsAt).toISOString() : null,
          seatsAllocated: updated.seatsAllocated,
          planId: updated.planId ?? effectivePlan.id,
          pendingPlanId: updated.pendingPlanId === undefined ? scheduledPlanId : updated.pendingPlanId,
        },
      };
    });

    if (subscription.status === "ACTIVE" && previousSubscription) {
      const becameActive = previousSubscription.status !== "ACTIVE";
      const wasExtended =
        previousSubscription.status === "ACTIVE" &&
        subscription.endsAt &&
        new Date(subscription.endsAt).getTime() !== new Date(previousSubscription.endsAt).getTime();
      const trigger = becameActive
        ? "ORGANISATION_SUBSCRIPTION_ACTIVATED"
        : wasExtended
          ? "ORGANISATION_SUBSCRIPTION_RENEWED"
          : null;

      if (trigger) {
        const recipientEmail = previousSubscription.organisation?.email;
        const variables = {
          organisationName: previousSubscription.organisation?.name || "your organisation",
          planName: previousSubscription.plan?.name || "your plan",
          startsAt: subscription.startsAt
            ? new Date(subscription.startsAt).toLocaleDateString("en-IN")
            : "",
          endsAt: subscription.endsAt
            ? new Date(subscription.endsAt).toLocaleDateString("en-IN")
            : "",
          seatsAllocated: subscription.seatsAllocated ?? "",
        };

        try {
          if (recipientEmail) {
            await sendTriggeredTemplateEmail({
              trigger,
              recipientEmail,
              variables,
            });
          }
        } catch (emailError) {
          console.error(`Subscription ${trigger} email failed:`, emailError.message);
        }

        await notifySuperAdmins({
          title: becameActive
            ? "Organisation subscription activated"
            : "Organisation subscription renewed",
          message: `${previousSubscription.organisation?.name || "An organisation"} ${becameActive ? "activated" : "renewed"} the ${previousSubscription.plan?.name || "selected"} subscription through ${new Date(subscription.endsAt).toLocaleDateString("en-IN")}.`,
          category: "SUBSCRIPTION",
          organisationId: subscription.organisationId,
        });
      }
    }

    if (planChangeNotice && previousSubscription?.organisation?.email) {
      try {
        await sendTriggeredTemplateEmail({
          trigger: planChangeNotice.trigger,
          recipientEmail: previousSubscription.organisation.email,
          variables: {
            organisationName: previousSubscription.organisation?.name || "your organisation",
            planName: planChangeNotice.planName,
            startsAt: subscription.startsAt
              ? new Date(subscription.startsAt).toLocaleDateString("en-IN")
              : "",
            endsAt: subscription.endsAt
              ? new Date(subscription.endsAt).toLocaleDateString("en-IN")
              : "",
            seatsAllocated: subscription.seatsAllocated ?? "",
          },
        });
      } catch (emailError) {
        console.error(`Subscription ${planChangeNotice.trigger} email failed:`, emailError.message);
      }
    }

    return res.json({ message: "Subscription updated", subscription });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Subscription not found" });
    if (["PAYMENT_REQUIRED", "SEAT_LIMIT", "INVALID_ACTIVE_DATES", "INACTIVE_ORGANISATION", "STUDENT_CAPACITY", "INVALID_PLAN", "UPGRADE_PAYMENT_REQUIRED", "PAYMENT_ALREADY_APPLIED"].includes(error.code)) {
      return res.status(409).json({ message: error.message });
    }
    return fail(res, error, "Failed to update subscription");
  }
};

const listPayments = async (req, res) => {
  try {
    const payments = await prisma.paymentTransaction.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        organisation: { select: { id: true, name: true } },
        subscription: { select: { id: true, status: true } },
        coursePurchase: { include: { course: { select: { id: true, title: true } } } },
        publishingCourse: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ payments });
  } catch (error) {
    return fail(res, error, "Failed to fetch payments");
  }
};

const createPaymentCheckout = async (req, res) => {
  try {
    const checkout = await createCheckoutSession(req.body);
    return res.status(201).json({ checkout });
  } catch (error) {
    if (error.code === "PAYMENT_PROVIDER_NOT_CONFIGURED") {
      return res.status(503).json({ message: "Payment processing is unavailable until a provider is configured" });
    }
    return fail(res, error, "Failed to start payment checkout");
  }
};

const refundPaymentTransaction = async (req, res) => {
  try {
    const refund = await refundPayment(req.params.id, req.body?.amount);
    return res.json({ refund });
  } catch (error) {
    if (error.code === "PAYMENT_PROVIDER_NOT_CONFIGURED") {
      return res.status(503).json({ message: "Refunds are unavailable until a payment provider is configured" });
    }
    if (error.code === "P2025") return res.status(404).json({ message: "Payment not found" });
    return fail(res, error, "Failed to refund payment");
  }
};

const listInstructors = async (req, res) => {
  try {
    const instructors = await prisma.user.findMany({
      where: { roles: { some: { role: "INSTRUCTOR" } } },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
        instructedCourses: {
          select: {
            id: true,
            title: true,
            status: true,
            revenueAllocations: { select: { eligibleNetAmount: true, instructorAmount: true, status: true } },
          },
        },
        instructorPayouts: { select: { id: true, amount: true, status: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const result = instructors.map((instructor) => {
      const allocations = instructor.instructedCourses.flatMap((course) => course.revenueAllocations);
      return {
        ...instructor,
        courseCount: instructor.instructedCourses.length,
        pendingEarnings: allocations.filter((item) => item.status !== "PAID").reduce((sum, item) => sum + Number(item.instructorAmount), 0),
        paidEarnings: allocations.filter((item) => item.status === "PAID").reduce((sum, item) => sum + Number(item.instructorAmount), 0),
      };
    });
    return res.json({ instructors: result });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructors");
  }
};

const getInstructorEarnings = async (req, res) => {
  try {
    const instructor = await prisma.user.findFirst({
      where: { id: req.params.id, roles: { some: { role: "INSTRUCTOR" } } },
      select: {
        id: true,
        name: true,
        instructedCourses: {
          select: {
            id: true,
            title: true,
            revenueAllocations: {
              include: { payment: { select: { id: true, status: true, createdAt: true } } },
              orderBy: { createdAt: "desc" },
            },
          },
        },
        instructorPayouts: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!instructor) return res.status(404).json({ message: "Instructor not found" });
    return res.json({ instructor });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor earnings");
  }
};

const listRevenueAllocations = async (req, res) => {
  try {
    const allocations = await prisma.courseRevenueAllocation.findMany({
      include: {
        course: { select: { id: true, title: true } },
        instructor: { select: { id: true, name: true, email: true } },
        payment: { select: { id: true, status: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const payouts = await prisma.instructorPayout.findMany({
      include: { instructor: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ allocations, payouts });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor revenue records");
  }
};

const allocateCourseRevenue = async ({ paymentId, courseId, eligibleNetAmount }) => {
  const net = Number(eligibleNetAmount);
  if (!Number.isFinite(net) || net <= 0) throw new Error("eligibleNetAmount must be positive");
  return prisma.$transaction(async (tx) => {
    const [payment, course] = await Promise.all([
      tx.paymentTransaction.findUnique({ where: { id: paymentId }, select: { id: true, status: true, type: true } }),
      tx.course.findUnique({ where: { id: courseId }, select: { id: true, instructorId: true } }),
    ]);
    if (!payment || payment.status !== "SUCCEEDED") throw new Error("Revenue requires a verified successful payment");
    if (payment.type !== "INDIVIDUAL_COURSE_PURCHASE") throw new Error("Only course-level purchase revenue can be allocated");
    if (!course) throw new Error("Course not found");
    const instructorAmount = Math.round(net * 20) / 100;
    const platformAmount = Math.round((net - instructorAmount) * 100) / 100;
    return tx.courseRevenueAllocation.create({
      data: {
        paymentId,
        courseId,
        instructorId: course.instructorId,
        eligibleNetAmount: net,
        instructorAmount,
        platformAmount,
      },
    });
  });
};

// Super Admin: record a verified offline/manual subscription payment.
// A real payment provider is not configured yet, so an authorised Super Admin
// records payments received outside the platform (bank transfer/UPI) with the
// external reference. providerReference is unique, which prevents duplicates.
const recordPayment = async (req, res) => {
  const {
    type, amount, currency, provider, providerReference,
    subscriptionId, organisationId, userId, note,
    coursePurchaseId, publishingCourseId,
  } = req.body || {};

  const recordableTypes = [
    "ORGANISATION_SUBSCRIPTION",
    "INDIVIDUAL_COURSE_PURCHASE",
    "INSTRUCTOR_PUBLISHING_FEE",
  ];
  if (!recordableTypes.includes(type)) {
    return res.status(400).json({
      message: "Unsupported payment type for manual recording",
    });
  }
  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ message: "A positive payment amount is required" });
  }
  if (!text(providerReference)) {
    return res.status(400).json({ message: "providerReference is required" });
  }

  const paymentPayload = (extra) => ({
    type,
    status: "SUCCEEDED",
    amount: parsedAmount,
    currency: text(currency) ? currency.trim().toUpperCase() : "INR",
    provider: text(provider) ? provider.trim() : "MANUAL",
    providerReference: providerReference.trim(),
    idempotencyKey: `manual-${providerReference.trim()}`,
    ...extra,
  });
  const auditPayment = (tx, payment, context) =>
    tx.auditLog.create({
      data: {
        actorId: req.user.userId,
        action: "PAYMENT_RECORDED",
        resourceType: "PaymentTransaction",
        resourceId: payment.id,
        after: {
          type: payment.type,
          status: payment.status,
          amount: payment.amount?.toString(),
          providerReference: payment.providerReference,
          ...context,
          note: text(note) ? note.trim() : null,
        },
        organisationId: context.organisationId || null,
        ipAddress: req.ip,
      },
    });

  // Learner individual course purchase: verifies the pending purchase, marks
  // it PAID and applies the existing 20/80 instructor revenue allocation.
  if (type === "INDIVIDUAL_COURSE_PURCHASE") {
    if (!text(coursePurchaseId)) {
      return res.status(400).json({ message: "coursePurchaseId is required" });
    }
    try {
      const purchase = await prisma.coursePurchase.findUnique({
        where: { id: coursePurchaseId.trim() },
        select: {
          id: true, learnerId: true, courseId: true, amount: true, status: true,
          learner: { select: { name: true, email: true } },
          course: { select: { title: true } },
        },
      });
      if (!purchase) return res.status(404).json({ message: "Course purchase not found" });
      if (purchase.status === "PAID") {
        return res.status(409).json({ message: "This purchase is already paid" });
      }
      if (parsedAmount < Number(purchase.amount)) {
        return res.status(400).json({ message: "Recorded amount does not cover the course price" });
      }
      const alreadyPaid = await prisma.paymentTransaction.findFirst({
        where: { coursePurchaseId: purchase.id, type, status: "SUCCEEDED" },
        select: { id: true },
      });
      if (alreadyPaid) {
        return res.status(409).json({ message: "A verified payment already exists for this purchase" });
      }

      const payment = await prisma.$transaction(async (tx) => {
        const created = await tx.paymentTransaction.create({
          data: paymentPayload({ coursePurchaseId: purchase.id, userId: purchase.learnerId }),
        });
        await tx.coursePurchase.update({ where: { id: purchase.id }, data: { status: "PAID" } });
        await auditPayment(tx, created, { coursePurchaseId: purchase.id, courseId: purchase.courseId });
        return created;
      });

      try {
        await allocateCourseRevenue({
          paymentId: payment.id,
          courseId: purchase.courseId,
          eligibleNetAmount: parsedAmount,
        });
      } catch (allocationError) {
        console.error("Course revenue allocation failed:", allocationError.message);
      }

      await notifySuperAdmins({
        title: "Course purchase payment recorded",
        message: `A verified ${payment.currency} ${parsedAmount.toLocaleString("en-IN")} payment was recorded for an individual course purchase (${providerReference.trim()}).`,
        category: "PAYMENT",
      });

      if (purchase.learner?.email) {
        await sendTriggeredTemplateEmail({
          trigger: "COURSE_PURCHASE_CONFIRMED",
          recipientEmail: purchase.learner.email,
          variables: {
            name: purchase.learner.name,
            courseName: purchase.course?.title || "your course",
            amount: parsedAmount.toLocaleString("en-IN"),
            currency: payment.currency,
            transactionReference: providerReference.trim(),
          },
        });
      }

      return res.status(201).json({
        message: "Payment recorded and course access activated",
        payment: {
          id: payment.id,
          type: payment.type,
          status: payment.status,
          amount: Number(payment.amount),
          currency: payment.currency,
          providerReference: payment.providerReference,
        },
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({ message: "A payment with this reference has already been recorded" });
      }
      return fail(res, error, "Failed to record payment");
    }
  }

  // Instructor publishing fee: linked to the course being published; the
  // paying user must be that course's instructor.
  if (type === "INSTRUCTOR_PUBLISHING_FEE") {
    if (!text(publishingCourseId)) {
      return res.status(400).json({ message: "publishingCourseId is required" });
    }
    try {
      const course = await prisma.course.findUnique({
        where: { id: publishingCourseId.trim() },
        select: {
          id: true, title: true, instructorId: true,
          instructor: { select: { name: true, email: true } },
        },
      });
      if (!course) return res.status(404).json({ message: "Course not found" });
      const feeUserId = text(userId) ? userId.trim() : course.instructorId;
      if (feeUserId !== course.instructorId) {
        return res.status(400).json({ message: "userId must be the instructor who owns the course" });
      }

      const payment = await prisma.$transaction(async (tx) => {
        const created = await tx.paymentTransaction.create({
          data: paymentPayload({ publishingCourseId: course.id, userId: feeUserId }),
        });
        await auditPayment(tx, created, { publishingCourseId: course.id, courseTitle: course.title });
        return created;
      });

      await notifySuperAdmins({
        title: "Instructor publishing fee recorded",
        message: `A verified ${payment.currency} ${parsedAmount.toLocaleString("en-IN")} publishing fee was recorded for "${course.title}" (${providerReference.trim()}).`,
        category: "PAYMENT",
      });

      if (course.instructor?.email) {
        await sendTriggeredTemplateEmail({
          trigger: "INSTRUCTOR_PUBLISHING_FEE_CONFIRMED",
          recipientEmail: course.instructor.email,
          variables: {
            name: course.instructor.name,
            courseName: course.title,
            amount: parsedAmount.toLocaleString("en-IN"),
            currency: payment.currency,
            transactionReference: providerReference.trim(),
          },
        });
      }

      return res.status(201).json({
        message: "Publishing fee payment recorded",
        payment: {
          id: payment.id,
          type: payment.type,
          status: payment.status,
          amount: Number(payment.amount),
          currency: payment.currency,
          providerReference: payment.providerReference,
        },
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({ message: "A payment with this reference has already been recorded" });
      }
      return fail(res, error, "Failed to record payment");
    }
  }

  // ORGANISATION_SUBSCRIPTION — existing manual recording path.
  if (!text(subscriptionId)) {
    return res.status(400).json({ message: "subscriptionId is required" });
  }

  try {
    const subscription = await prisma.organisationSubscription.findUnique({
      where: { id: subscriptionId.trim() },
      select: {
        id: true, organisationId: true, status: true,
        organisation: { select: { name: true, email: true } },
        plan: { select: { name: true } },
      },
    });
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    if (organisationId && organisationId.trim() !== subscription.organisationId) {
      return res.status(400).json({ message: "organisationId does not match the subscription" });
    }

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.paymentTransaction.create({
        data: {
          type: "ORGANISATION_SUBSCRIPTION",
          status: "SUCCEEDED",
          amount: parsedAmount,
          currency: text(currency) ? currency.trim().toUpperCase() : "INR",
          provider: text(provider) ? provider.trim() : "MANUAL",
          providerReference: providerReference.trim(),
          idempotencyKey: `manual-${providerReference.trim()}`,
          subscriptionId: subscription.id,
          organisationId: subscription.organisationId,
          userId: text(userId) ? userId.trim() : req.user.userId,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "PAYMENT_RECORDED",
          resourceType: "PaymentTransaction",
          resourceId: created.id,
          after: {
            type: created.type,
            status: created.status,
            amount: created.amount?.toString(),
            providerReference: created.providerReference,
            subscriptionId: subscription.id,
            note: text(note) ? note.trim() : null,
          },
          organisationId: subscription.organisationId,
          ipAddress: req.ip,
        },
      });
      return created;
    });

    await notifySuperAdmins({
      title: "Subscription payment recorded",
      message: `A verified ${payment.currency} ${Number(payment.amount).toLocaleString("en-IN")} payment was recorded for a subscription (${providerReference.trim()}).`,
      category: "PAYMENT",
      organisationId: subscription.organisationId,
    });

    if (subscription.organisation?.email) {
      await sendTriggeredTemplateEmail({
        trigger: "ORGANISATION_SUBSCRIPTION_PAYMENT_CONFIRMED",
        recipientEmail: subscription.organisation.email,
        variables: {
          organisationName: subscription.organisation.name || "your organisation",
          planName: subscription.plan?.name || "your plan",
          amount: Number(payment.amount).toLocaleString("en-IN"),
          currency: payment.currency,
          transactionReference: providerReference.trim(),
        },
      });
    }

    return res.status(201).json({
      message: "Payment recorded successfully",
      payment: {
        id: payment.id,
        type: payment.type,
        status: payment.status,
        amount: Number(payment.amount),
        currency: payment.currency,
        providerReference: payment.providerReference,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "A payment with this reference has already been recorded",
      });
    }
    return fail(res, error, "Failed to record payment");
  }
};

module.exports = {
  listPublicPlans,
  listPlans,
  createPlan,
  updatePlan,
  listSubscriptions,
  createSubscription,
  updateSubscription,
  listPayments,
  createPaymentCheckout,
  refundPaymentTransaction,
  recordPayment,
  listInstructors,
  getInstructorEarnings,
  listRevenueAllocations,
  allocateCourseRevenue,
};



import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function InstructorOnboardingPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [application, setApplication] = useState(null);
  const [fee, setFee] = useState(null);
  const [canPay, setCanPay] = useState(false);
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [feeConfigured, setFeeConfigured] = useState(false);

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOnboarding() {
      if (!token) {
        setError("The onboarding link is missing its access token.");
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest(
          `/instructor-applications/onboarding?token=${encodeURIComponent(token)}`
        );

        if (!active) return;

        setApplication(data.application);
        setFee(data.onboardingFee);
        setCanPay(data.canPay);
        setAlreadyVerified(data.alreadyVerified);
        setFeeConfigured(data.feeConfigured);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOnboarding();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleDemoPayment(simulateFailure = false) {
    setPaying(true);
    setError("");
    setMessage("");
    setPaymentStatus("");

    try {
      const data = await apiRequest(
        "/instructor-applications/onboarding/pay",
        {
          method: "POST",
          body: JSON.stringify({
            token,
            simulateFailure,
          }),
        }
      );

      setMessage(data.message || "Payment request completed.");
      setPaymentStatus(data.outcome || "");

      if (data.outcome === "SUCCEEDED") {
        setCanPay(false);
        setAlreadyVerified(true);
        setApplication((previous) =>
          previous ? { ...previous, status: "PAYMENT_VERIFIED" } : previous
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  }

  const formatFee = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <main className="instructor-onboarding-page">
      <section className="instructor-onboarding-card">
        <div className="onboarding-brand">NEXORA</div>

        <p className="onboarding-eyebrow">
          INSTRUCTOR ACCOUNT SETUP
        </p>

        <h1>Complete Your Onboarding</h1>

        <p className="onboarding-intro">
          Welcome to NEXORA. Review your application and onboarding status below.
        </p>

        {loading && <p>Loading your onboarding details...</p>}

        {!loading && error && (
          <div className="onboarding-alert onboarding-error" role="alert">
            {error}
          </div>
        )}

        {!loading && application && (
          <>
            <div className="onboarding-applicant">
              <h2>Application Details</h2>

              <div className="onboarding-detail">
                <span>Name</span>
                <strong>{application.name}</strong>
              </div>

              <div className="onboarding-detail">
                <span>Email</span>
                <strong>{application.email}</strong>
              </div>

              <div className="onboarding-detail">
                <span>Area of expertise</span>
                <strong>{application.areaOfExpertise || "Not specified"}</strong>
              </div>

              <div className="onboarding-detail">
                <span>Experience</span>
                <strong>{application.yearsExperience ?? "Not specified"}</strong>
              </div>

              <div className="onboarding-detail">
                <span>Application status</span>
                <strong>{application.status.replaceAll("_", " ")}</strong>
              </div>
            </div>

            {alreadyVerified && (
              <div className="onboarding-alert onboarding-success">
                Your onboarding payment has been verified.
                {application.accountActive
                  ? " Your instructor account is active. You can sign in."
                  : " Check your email for the account activation link."}
              </div>
            )}

            {!alreadyVerified && canPay && (
              <div className="onboarding-payment">
                <h2>Onboarding Fee</h2>

                {feeConfigured && fee !== null ? (
                  <>
                    <div className="onboarding-fee">
                      {formatFee(fee)}
                    </div>

                    <div className="onboarding-demo-notice">
                      <strong>Demo payment environment</strong>
                      <p>
                        This is a simulated project payment. No real money
                        will be charged and no actual payment gateway is used.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="onboarding-pay-button"
                      disabled={paying}
                      onClick={() => handleDemoPayment(false)}
                    >
                      {paying ? "Processing..." : "Complete Demo Payment"}
                    </button>

                    {paymentStatus === "FAILED" && (
                      <button
                        type="button"
                        className="onboarding-retry-button"
                        disabled={paying}
                        onClick={() => handleDemoPayment(false)}
                      >
                        Try Again
                      </button>
                    )}

                    {/*
                      Failure simulation is intentionally not exposed as
                      a normal applicant-facing payment option.
                    */}
                  </>
                ) : (
                  <p>
                    The onboarding fee has not been configured yet.
                    Please contact NEXORA support.
                  </p>
                )}
              </div>
            )}

            {message && (
              <div
                className={`onboarding-alert ${
                  paymentStatus === "SUCCEEDED"
                    ? "onboarding-success"
                    : "onboarding-error"
                }`}
                role="status"
              >
                {message}
              </div>
            )}

            {alreadyVerified && application.accountActive && (
  <p className="onboarding-footer">
    <Link to="/login">Go to Login</Link>
  </p>
)}
          </>
        )}

        <p className="onboarding-footer">
          Need assistance? Please contact NEXORA support.
        </p>
      </section>
    </main>
  );
}

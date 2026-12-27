
import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { apiRequest } from "../services/api.js";
export default function InstructorApplicationPage() {


  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    areaOfExpertise: "",
    yearsExperience: "",
    qualifications: "",
    portfolioUrl: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback("");

    try {
      await apiRequest("/instructor-applications", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          yearsExperience: form.yearsExperience === "" ? null : Number(form.yearsExperience),
        }),
      });

      setFeedback(
        "Your application has been submitted successfully! Our team will review it."
      );

      setForm({
        name: "",
        email: "",
        phone: "",
        areaOfExpertise: "",
        yearsExperience: "",
        qualifications: "",
        portfolioUrl: "",
        message: "",
      });
    } catch (error) {
      setFeedback(error.message || "Unable to submit your application.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #d8cbd4",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#fff",
  };

  const labelStyle = {
    display: "block",
    marginBottom: "7px",
    color: "#493347",
    fontWeight: 600,
    fontSize: "14px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f7f1ec",
        padding: "45px 20px",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "22px",
            color: "#705b6d",
            fontSize: "13px",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          <Icon name="arrow" size={16} /> Back to NEXORA
        </Link>
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1 style={{ color: "#493347", fontSize: "32px" }}>
            Become a NEXORA Instructor
          </h1>
          <p style={{ color: "#705b6d", lineHeight: 1.7 }}>
            Share your knowledge, inspire learners and grow with NEXORA.
            Submit your application for our team to review.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            background: "#fff",
            padding: "30px",
            borderRadius: "16px",
            boxShadow: "0 8px 30px rgba(73,51,71,0.08)",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div>
              <label style={labelStyle}>Full Name *</label>
              <input style={inputStyle} name="name" value={form.name} onChange={handleChange} required />
            </div>

            <div>
              <label style={labelStyle}>Email Address *</label>
              <input style={inputStyle} type="email" name="email" value={form.email} onChange={handleChange} required />
            </div>

            <div>
              <label style={labelStyle}>Phone Number</label>
              <input style={inputStyle} name="phone" value={form.phone} onChange={handleChange} />
            </div>

            <div>
              <label style={labelStyle}>Area of Expertise *</label>
              <input style={inputStyle} name="areaOfExpertise" value={form.areaOfExpertise} onChange={handleChange} required />
            </div>

            <div>
              <label style={labelStyle}>Years of Experience</label>
              <input style={inputStyle} type="number" min="0" max="60" name="yearsExperience" value={form.yearsExperience} onChange={handleChange} />
            </div>

            <div>
              <label style={labelStyle}>Qualifications</label>
              <input style={inputStyle} name="qualifications" value={form.qualifications} onChange={handleChange} />
            </div>
          </div>

          <div style={{ marginTop: "20px" }}>
            <label style={labelStyle}>Portfolio / LinkedIn URL</label>
            <input style={inputStyle} type="url" name="portfolioUrl" value={form.portfolioUrl} onChange={handleChange} />
          </div>

          <div style={{ marginTop: "20px" }}>
            <label style={labelStyle}>Tell us about yourself</label>
            <textarea
              style={{ ...inputStyle, minHeight: "120px", resize: "vertical" }}
              name="message"
              value={form.message}
              onChange={handleChange}
              placeholder="Describe your teaching experience and expertise..."
            />
          </div>

          {feedback && (
            <p style={{ color: feedback.includes("successfully") ? "green" : "#b42318", marginTop: "18px" }}>
              {feedback}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: "24px",
              width: "100%",
              padding: "14px",
              border: "none",
              borderRadius: "8px",
              background: "#705b6d",
              color: "#fff",
              fontSize: "15px",
              fontWeight: 600,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Submitting..." : "Submit Application"}
          </button>
        </form>
      </div>
    </main>
  );
}

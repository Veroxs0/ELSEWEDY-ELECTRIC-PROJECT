import { useEffect, useRef, useState } from "react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import HomeAtmosphere from "../components/HomeAtmosphere";
import FeatureIcon from "../components/FeatureIcon";
import { submitContactInquiryApi } from "../services/api";

import "./Home.css";

import HeroTransformerVisual from "../components/HeroTransformerVisual";

function AboutTransformer() {
  const stage = useRef(null);
  const [active, setActive] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (!stage.current || active) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setActive(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [active]);

  return (
    <div className="about-stage" ref={stage}>
      <HeroTransformerVisual active={active} />
    </div>
  );
}

function Home() {
  const [inquiryState, setInquiryState] = useState({ status: "idle", message: "" });

  const submitInquiry = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const inquiry = Object.fromEntries(new FormData(form));
    setInquiryState({ status: "sending", message: "" });
    try {
      const response = await submitContactInquiryApi(inquiry);
      form.reset();
      setInquiryState({ status: "success", message: response.message });
    } catch (error) {
      setInquiryState({ status: "error", message: error.message || "Unable to submit your inquiry." });
    }
  };

  return (
    <div className="home-page">
      <HomeAtmosphere />
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <div className="hero-landscape-area">
        <section className="hero-section" id="home">
          <div className="hero-content">
            <h1>
              AI-powered transformer engineering and cost intelligence
            </h1>

            <p>
              Extract customer requirements from PDFs, verify design specifications, match BOM supplier codes, and simulate copper price volatility in real time.
            </p>

            <div className="hero-note">
              Built for complex engineering workflows and ISO/IEC compliance.
            </div>
          </div>

          <div className="hero-visual">
            <HeroTransformerVisual dry />
          </div>
        </section>
        </div>

        {/* FEATURES */}
        <section className="features-section">
          <div className="feature">
            <span><FeatureIcon name="accuracy" /></span>
            <div>
              <h3>Higher Accuracy</h3>
              <p>Validated designs and components</p>
            </div>
          </div>

          <div className="feature">
            <span><FeatureIcon name="cost" /></span>
            <div>
              <h3>Lower Costs</h3>
              <p>Cost insights</p>
            </div>
          </div>

          <div className="feature">
            <span><FeatureIcon name="speed" /></span>
            <div>
              <h3>Faster Engineering</h3>
              <p>Save time through automation</p>
            </div>
          </div>

          <div className="feature">
            <span><FeatureIcon name="compliance" /></span>
            <div>
              <h3>Reliable Compliance</h3>
              <p>IEC standards and best practices</p>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="about-section" id="about" aria-labelledby="about-title">
          <div className="about-inner">
            <header className="about-intro">
              <h2 id="about-title">About <span>SWEDEC AI</span></h2>
              <h3>Powering the Future of Transformer Engineering</h3>
              <p>
                SWEDEC AI is an AI-powered platform that connects transformer
                specifications, engineering, and cost intelligence.
                Our platform helps manufacturers, engineers, and procurement
                teams design accurate, compliant, and cost-efficient
                transformers with confidence.
              </p>
            </header>

            <AboutTransformer />
            <div className="about-stats">
              <div><strong>100%</strong><small>Design Validation</small></div>
              <div><strong>50%</strong><small>Faster Engineering</small></div>
              <div><strong>20%</strong><small>Lower Total Cost</small></div>
            </div>
          </div>
        </section>

        {/* SERVICES */}
        <section className="services-section" id="services">
          <h2>Services</h2>

          <h3>
            From complex workflows to intelligent engineering
          </h3>

          <p className="services-intro">
            SWEDEC AI combines AI, industry knowledge, and real-time data
            to help you move from specifications to optimized designs
            and cost-efficient solutions — faster.
          </p>

          <div className="services-grid">
            <article className="service-card">
              <span className="service-number">01</span>

              <h4>AI-Powered Specification Analysis</h4>

              <p>
                Upload customer specifications and let our AI analyze,
                compare and validate requirements against industry standards.
              </p>

              <ul>
                <li>Automatic detection of missing data</li>
                <li>Standards compliance (IEC / IEEE)</li>
                <li>Instant design feasibility checks</li>
              </ul>

              <small>Module: SpecEngine</small>
            </article>

            <article className="service-card">
              <span className="service-number">02</span>

              <h4>Intelligent BOM and supplier matching</h4>

              <p>
                Get accurate bills of materials and match components
                with the best suppliers based on availability, quality,
                and cost metrics.
              </p>

              <ul>
                <li>Automatic BOM generation</li>
                <li>Supplier matching and cost comparison</li>
                <li>Real-time supply chain inventory</li>
              </ul>

              <small>Module: BOMOptimizer</small>
            </article>

            <article className="service-card">
              <span className="service-number">03</span>

              <h4>Smart Cost Intelligence</h4>

              <p>
                Simulate copper-price volatility and get real-time
                cost insights to make better procurement and transformer
                design decisions.
              </p>

              <ul>
                <li>Copper price forecasting models</li>
                <li>Cost comparisons across scenarios</li>
                <li>Total cost and efficiency optimization</li>
              </ul>

              <small>Module: CostIntel</small>
            </article>
          </div>
        </section>

        {/* CONTACT */}
        <section className="contact-section" id="contact">
          <h2>Contact Us</h2>

          <form
            className="contact-form"
            onSubmit={submitInquiry}
          >
            <h3>Talk to our team</h3>

            <p>
              Tell us a little about your needs, and our team can help you
              explore the right solution.
            </p>

            <div className="contact-grid">
              <label>
                Full name *
                <input
                  type="text"
                  name="full_name"
                  placeholder="Your full name"
                  required
                />
              </label>

              <label>
                Work email *
                <input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  required
                />
              </label>

              <label>
                Company name *
                <input
                  type="text"
                  name="company"
                  placeholder="Company name"
                  required
                />
              </label>

              <label>
                Job role *
                <select name="role" required defaultValue="">
                  <option value="" disabled>Select your role</option>
                  <option>Engineering</option>
                  <option>Procurement</option>
                  <option>Management</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="full-field">
                What would you like to discuss? *
                <select name="topic" required defaultValue="">
                  <option value="" disabled>Select a topic</option>
                  <option>Request a Demo</option>
                  <option>Specification Analysis</option>
                  <option>BOM & Supplier Matching</option>
                  <option>Cost Intelligence</option>
                </select>
              </label>

              <label className="full-field">
                Message (optional)
                <textarea
                  name="message"
                  maxLength={5000}
                  placeholder="Tell us more about your requirements..."
                  rows="4"
                />
              </label>
            </div>

            <button type="submit" className="send-button" disabled={inquiryState.status === "sending"}>
              {inquiryState.status === "sending" ? "Sending…" : "Send inquiry →"}
            </button>

            {inquiryState.message && (
              <p role={inquiryState.status === "error" ? "alert" : "status"} className="inquiry-status">
                {inquiryState.message}
              </p>
            )}

            <small className="privacy-note">
              Your information will only be used to respond to your inquiry.
            </small>
          </form>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;

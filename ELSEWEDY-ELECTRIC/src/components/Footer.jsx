import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <h3>SWEDEC AI</h3>
          <p>
            A workspace for transformer specifications, engineering analysis,
            and bill of materials planning.
          </p>
        </div>

        <nav aria-label="Explore SWEDEC AI">
          <h4>Explore</h4>
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact us</a>
        </nav>

        <nav aria-label="Workspace">
          <h4>Workspace</h4>
          <Link to="/login">Sign in</Link>
          <Link to="/user-signup">Create a user account</Link>
          <Link to="/signup">Create a company account</Link>
        </nav>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SWEDEC AI. All rights reserved.</span>
      </div>
    </footer>
  );
}

export default Footer;

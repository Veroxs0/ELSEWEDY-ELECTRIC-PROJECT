import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AuthBrandMark from "../components/AuthBrandMark";
import "./Splash.css";

function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/home", { replace: true });
  }, [navigate]);

  return (
    <div className="splash-container">
      <div className="splash-logo"><AuthBrandMark /></div>
    </div>
  );
}

export default Splash;

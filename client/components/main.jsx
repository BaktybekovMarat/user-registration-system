import { createRoot } from "react-dom/client";
import RegistrationForm from "./RegistrationForm.jsx";
import EmailVerification from "./EmailVerification.jsx";
import "./index.css";

const currentPath = window.location.pathname;

const isVerificationPage =
  currentPath === "/verify-email" || currentPath === "/verify-email/";

createRoot(document.getElementById("root")).render(
  isVerificationPage ? <EmailVerification /> : <RegistrationForm />,
);

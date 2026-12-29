import { useEffect, useState } from "react";

export default function EmailVerification() {
  const token = new URLSearchParams(window.location.search)
    .get("token")
    ?.trim();
  const [verification, setVerification] = useState({
    status: token ? "loading" : "error",
    message: token
      ? "Verifying your email..."
      : "Verification token is missing. Open the complete link from your email.",
  });

  useEffect(() => {
    if (!token) return;

    let active = true;
    const controller = new AbortController();

    async function verifyEmail() {
      try {
        const query = new URLSearchParams({ token });
        const response = await fetch(`/api/auth/verify-email?${query}`, {
          signal: controller.signal,
        });
        const result = await response.json().catch(() => null);

        if (!active) return;

        if (!response.ok || result?.success !== true) {
          setVerification({
            status: "error",
            message:
              typeof result?.message === "string"
                ? result.message
                : "Unable to verify email. The server returned an unexpected response.",
          });
          return;
        }

        setVerification({
          status: "success",
          message: "Your email has been verified successfully.",
        });
      } catch (error) {
        if (!active || error.name === "AbortError") return;

        setVerification({
          status: "error",
          message:
            "Unable to connect to server. Please open this link again later.",
        });
      }
    }

    verifyEmail();

    return () => {
      active = false;
      controller.abort();
    };
  }, [token]); 

  return (
    <main className="form-container">
      <h1 className="form-title">Email verification</h1>

      <p
        className={
          verification.status === "error" ? "form-errors" : "form-success"
        }
        role={verification.status === "error" ? "alert" : "status"}
      >
        {verification.message}
      </p>

      <a className="default-button" href="/">
        Back to registration
      </a>
    </main>
  );
}

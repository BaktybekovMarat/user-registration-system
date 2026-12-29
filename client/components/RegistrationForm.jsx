import { useState } from "react";
import { useForm } from "react-hook-form";

export default function RegistrationForm() {
  const [message, setMessage] = useState("");

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    setMessage("");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: data.username,
          email: data.email,
          password: data.password,
          profile: {
            firstName: data.firstName,
            lastName: data.lastName,
            bio: data.bio,
          },
        }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || result?.success !== true) {
       
        const serverMessage = Array.isArray(result?.errors)
          ? result.errors.join(", ")
          : result?.message;

        setError("root.server", {
          type: "server",
          message: serverMessage || "Registration failed. Please try again later.",
        });

        return;
      }

      setMessage("Registration successful. Please verify your email.");

      reset();
    } catch (error) {
      setError("root.server", {
        type: "server",
        message: "Unable to connect to server",
      });
    }
  };

  return (
    <form
      className="form-container"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <h1 className="form-title">Sign Up</h1>

      {message && <p className="form-success">{message}</p>}

      {errors.root?.server && (
        <p className="form-errors">{errors.root.server.message}</p>
      )}

      <input
        className="input"
        type="text"
        placeholder="Username"
        autoFocus
        {...register("username", {
          required: "Username is required",
          minLength: {
            value: 6,
            message: "Minimum 6 characters",
          },
          maxLength: {
            value: 20,
            message: "Maximum 20 characters",
          },
        })}
      />

      {errors.username && (
        <p className="form-errors">{errors.username.message}</p>
      )}

      <input
        className="input"
        type="email"
        placeholder="Email address"
        {...register("email", {
          required: "Email is required",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Enter a valid email address",
          },
        })}
      />

      {errors.email && <p className="form-errors">{errors.email.message}</p>}

      <input
        className="input"
        type="password"
        placeholder="Password"
        {...register("password", {
          required: "Password is required",
          minLength: {
            value: 8,
            message: "Minimum 8 characters",
          },
          pattern: {
            value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])/,
            message:
              "Password must contain uppercase, lowercase, number and special character",
          },
          validate: (value) =>
            new TextEncoder().encode(value).length <= 72 ||
            "Password must not exceed 72 bytes",
        })}
      />

      {errors.password && (
        <p className="form-errors">{errors.password.message}</p>
      )}

      <input
        className="input"
        type="password"
        placeholder="Repeat password"
        {...register("repeatPassword", {
          required: "Please repeat your password",
          validate: (value) =>
            value === getValues("password") || "Passwords do not match",
        })}
      />

      {errors.repeatPassword && (
        <p className="form-errors">{errors.repeatPassword.message}</p>
      )}

      <input
        className="input"
        type="text"
        placeholder="First name"
        {...register("firstName", {
          required: "First name is required",
          minLength: {
            value: 2,
            message: "Minimum 2 characters",
          },
          maxLength: {
            value: 20,
            message: "Maximum 20 characters",
          },
        })}
      />

      {errors.firstName && (
        <p className="form-errors">{errors.firstName.message}</p>
      )}

      <input
        className="input"
        type="text"
        placeholder="Last name"
        {...register("lastName", {
          required: "Last name is required",
          minLength: {
            value: 2,
            message: "Minimum 2 characters",
          },
          maxLength: {
            value: 20,
            message: "Maximum 20 characters",
          },
        })}
      />

      {errors.lastName && (
        <p className="form-errors">{errors.lastName.message}</p>
      )}

      <textarea
        className="input"
        placeholder="Bio (optional)"
        {...register("bio", {
          maxLength: {
            value: 200,
            message: "Maximum 200 characters",
          },
        })}
      />

      {errors.bio && <p className="form-errors">{errors.bio.message}</p>}

      <button className="default-button" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Registering..." : "Sign Up"}
      </button>
    </form>
  );
}

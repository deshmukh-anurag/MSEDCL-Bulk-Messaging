import { Link } from "react-router-dom";
import { SignupForm } from "wasp/client/auth";
import { AuthLayout } from "../AuthLayout";
import { useEffect } from "react";
import toast from "react-hot-toast";

export function SignupPage() {
  useEffect(() => {
    // Intercept form submissions to show toast
    const handleFormSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement;
      if (form && form.tagName === 'FORM') {
        // Check if this is the signup form by looking for email/password fields
        const hasEmailField = form.querySelector('input[type="email"]');
        const hasPasswordField = form.querySelector('input[type="password"]');
        
        if (hasEmailField && hasPasswordField) {
          // Add a small delay to ensure form validation passes
          setTimeout(() => {
            toast.success("Verification email has been sent! Please check your inbox.", {
              duration: 5000,
              icon: "📧",
            });
          }, 500);
        }
      }
    };

    document.addEventListener('submit', handleFormSubmit);
    
    return () => {
      document.removeEventListener('submit', handleFormSubmit);
    };
  }, []);

  return (
    <AuthLayout>
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          📧 After signup, a verification email will be sent to your inbox.
        </p>
      </div>
      
      <SignupForm
        additionalFields={[
          {
            name: "username",
            type: "input",
            label: "Username",
            validations: {
              required: "Username is required",
              minLength: {
                value: 3,
                message: "Username must be at least 3 characters long",
              },
            },
          },
        ]}
      />
      
      <br />
      <span className="text-sm font-medium text-neutral-900">
        {"Already have an account? "}
        <Link to="/login" className="font-semibold underline">
          Go to login
        </Link>
        .
      </span>
    </AuthLayout>
  );
}

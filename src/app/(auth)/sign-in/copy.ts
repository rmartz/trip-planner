export const SIGN_IN_COPY = {
  appleButton: "Continue with Apple",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  errors: {
    "auth/cancelled-popup-request": "Sign-in was cancelled.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/popup-blocked":
      "Sign-in popup was blocked. Please allow popups for this site and try again.",
    "auth/popup-closed-by-user": "Sign-in was cancelled.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/user-not-found": "Invalid email or password.",
    "auth/wrong-password": "Invalid email or password.",
    default: "Something went wrong. Please try again.",
  },
  forgotPasswordLink: "Forgot password?",
  googleButton: "Continue with Google",
  orDivider: "or",
  passwordLabel: "Password",
  signUpLink: "Sign up",
  signUpPrompt: "Don't have an account?",
  submitButton: "Sign in",
  title: "Sign in",
} as const;

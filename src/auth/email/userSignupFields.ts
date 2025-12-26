import { defineUserSignupFields } from "wasp/server/auth";

export const userSignupFields = defineUserSignupFields({
  email: (data) => {
    if (!data.email) {
      throw new Error("Email is required.");
    }
    if (typeof data.email !== "string") {
      throw new Error("Email must be a string.");
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new Error("Invalid email format.");
    }
    return data.email;
  },

});

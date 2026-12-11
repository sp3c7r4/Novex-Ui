/* @info - Carries the forgot-password state between its three pages in memory
   only: the reset token is a short-lived credential, so it never goes to
   storage or the URL. A reload starts the flow again, by design. */
let email: string | null = null;
let resetToken: string | null = null;

export const resetFlow = {
  getEmail: () => email,
  setEmail: (value: string) => {
    email = value;
    resetToken = null;
  },
  getToken: () => resetToken,
  setToken: (value: string) => {
    resetToken = value;
  },
  clear: () => {
    email = null;
    resetToken = null;
  },
};

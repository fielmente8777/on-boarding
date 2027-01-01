// Reads the account email from the login token nexon returns (a JWT with an "Email" field).
// Only for telling accounts apart in this browser; nothing here checks the token.
export const tokenEmail = (token) => {
  try {
    return JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    )?.Email;
  } catch {
    return null;
  }
};

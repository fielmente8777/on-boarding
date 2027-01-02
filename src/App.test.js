import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

jest.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }) => children,
  GoogleLogin: () => <button type="button">Sign up with Google</button>,
}));

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe("App routes", () => {
  beforeEach(() => localStorage.clear());

  it("opens the sign-up page from the home address", () => {
    renderAt("/");
    expect(screen.getByRole("button", { name: /sign up with google/i })).toBeInTheDocument();
  });

  it("sends a visitor who is not signed in from the form back to sign-up", () => {
    renderAt("/onboarding/form");
    expect(screen.getByRole("button", { name: /sign up with google/i })).toBeInTheDocument();
  });
});

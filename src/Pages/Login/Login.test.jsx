import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Login from "./Login";
import * as api from "../../utils/emailCodeApi";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({ useNavigate: () => mockNavigate }), {
  virtual: true,
});
jest.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }) => children,
  GoogleLogin: () => <button type="button">Sign up with Google</button>,
}));
jest.mock("../../utils/verify", () => ({ verify: jest.fn() }));
jest.mock("../../utils/emailCodeApi", () => ({
  sendEmailCode: jest.fn(),
  verifyEmailCode: jest.fn(),
}));

const FACEBOOK_UA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0]";
const CHROME_UA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36";
const token = (email) =>
  `x.${btoa(JSON.stringify({ Email: email })).replace(/=+$/, "")}.y`;

const setUserAgent = (ua) =>
  Object.defineProperty(window.navigator, "userAgent", { value: ua, configurable: true });

const askForCode = async (email) => {
  fireEvent.change(await screen.findByLabelText(/work email/i), {
    target: { value: email },
  });
  fireEvent.click(screen.getByRole("button", { name: /email me a sign-up code/i }));
};

const enterCode = async (code) => {
  fireEvent.change(await screen.findByLabelText(/6-digit code/i), {
    target: { value: code },
  });
  fireEvent.click(screen.getByRole("button", { name: /verify and continue/i }));
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  window.fbq = jest.fn();
  window.dataLayer = [];
  process.env.REACT_APP_EMAIL_SIGNUP = "on";
  setUserAgent(FACEBOOK_UA);
});

afterAll(() => {
  delete process.env.REACT_APP_EMAIL_SIGNUP;
});

describe("Login: sign-up inside the Facebook / Instagram browser", () => {
  it("checks the code against the address it was sent to, even if the box changes", async () => {
    let finishSend;
    api.sendEmailCode.mockImplementation(
      () => new Promise((resolve) => (finishSend = resolve)),
    );
    api.verifyEmailCode.mockResolvedValue({
      status: true,
      token: token("owner@hotel.in"),
      onboarding: false,
    });

    render(<Login />);
    await askForCode("owner@hotel.in");
    const box = screen.getByLabelText(/work email/i);
    expect(box).toHaveAttribute("readonly");
    fireEvent.change(box, { target: { value: "typo@hotel.in" } });
    finishSend({ status: true, message: "Code sent" });

    await enterCode("123456");
    await waitFor(() =>
      expect(api.verifyEmailCode).toHaveBeenCalledWith("owner@hotel.in", "123456"),
    );
  });

  it("offers email sign-up first and lands on the form after the code", async () => {
    api.sendEmailCode.mockResolvedValue({ status: true, message: "Code sent" });
    api.verifyEmailCode.mockResolvedValue({
      status: true,
      token: token("owner@hotel.in"),
      onboarding: false,
    });

    render(<Login />);
    // Google stays available as the second choice.
    expect(screen.getByText(/use google in chrome/i)).toBeInTheDocument();
    await askForCode("owner@hotel.in");
    await enterCode("123456");

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/onboarding/form"));
    expect(api.verifyEmailCode).toHaveBeenCalledWith("owner@hotel.in", "123456");
    expect(localStorage.getItem("token")).toBe(token("owner@hotel.in"));
    expect(window.dataLayer).toContainEqual({ event: "eazotel_signup_started", method: "email" });
    expect(window.fbq).toHaveBeenCalledWith(
      "track",
      "CompleteRegistration",
      expect.objectContaining({ content_name: "Eazotel account created" }),
      expect.objectContaining({ eventID: expect.any(String) }),
    );
  });

  it("keeps the open-in-Chrome step when email sign-up is switched off", () => {
    process.env.REACT_APP_EMAIL_SIGNUP = "";
    render(<Login />);
    expect(screen.getByText(/continue in chrome/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/work email/i)).toBeNull();
  });

  it("asks for a full email before sending anything", async () => {
    render(<Login />);
    await askForCode("owner@hotel");

    expect(await screen.findByRole("alert")).toHaveTextContent(/full email address/i);
    expect(api.sendEmailCode).not.toHaveBeenCalled();
  });

  it("shows the server's message when the code is wrong", async () => {
    api.sendEmailCode.mockResolvedValue({ status: true, message: "Code sent" });
    api.verifyEmailCode.mockResolvedValue({ status: false, message: "That code is not right." });

    render(<Login />);
    await askForCode("owner@hotel.in");
    await enterCode("000000");

    expect(await screen.findByRole("alert")).toHaveTextContent("That code is not right.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("does not count a returning customer as a sign-up", async () => {
    api.sendEmailCode.mockResolvedValue({ status: true, message: "Code sent" });
    api.verifyEmailCode.mockResolvedValue({
      status: true,
      token: token("owner@hotel.in"),
      onboarding: true,
    });

    render(<Login />);
    await askForCode("owner@hotel.in");
    await enterCode("123456");

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/thank-you"));
    expect(window.fbq).not.toHaveBeenCalledWith(
      "track",
      "CompleteRegistration",
      expect.anything(),
      expect.anything(),
    );
  });
});

describe("Login: normal browser", () => {
  beforeEach(() => setUserAgent(CHROME_UA));

  it("shows Google, with email as a link underneath", () => {
    render(<Login />);
    expect(screen.getByRole("button", { name: /sign up with google/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /sign up with email/i }));
    expect(screen.getByLabelText(/work email/i)).toBeInTheDocument();
  });

  it("shows only Google when email sign-up is switched off", () => {
    process.env.REACT_APP_EMAIL_SIGNUP = "";
    render(<Login />);
    expect(screen.getByRole("button", { name: /sign up with google/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign up with email/i })).toBeNull();
  });
});

import {
  buildTracking,
  forgetMetaSignup,
  metaSignupAlreadySent,
  trackMetaAccountCreated,
} from "./analytics";

describe("Meta sign-up counted once per account", () => {
  beforeEach(() => {
    localStorage.clear();
    window.fbq = jest.fn();
  });

  it("sends CompleteRegistration when the account is made, only once", () => {
    trackMetaAccountCreated("owner@hotel.in");
    trackMetaAccountCreated("owner@hotel.in");

    expect(window.fbq).toHaveBeenCalledTimes(1);
    const [, name, , options] = window.fbq.mock.calls[0];
    expect(name).toBe("CompleteRegistration");
    expect(options.eventID).toBeTruthy();
    expect(metaSignupAlreadySent("owner@hotel.in")).toBe(true);
  });

  it("reuses that event id for the finished form, so the server copy is merged", () => {
    trackMetaAccountCreated("owner@hotel.in");
    const sentId = window.fbq.mock.calls[0][3].eventID;

    expect(buildTracking("owner@hotel.in").eventId).toBe(sentId);
    expect(buildTracking("someone@else.in").eventId).not.toBe(sentId);
  });

  it("starts fresh after the form is finished", () => {
    trackMetaAccountCreated("owner@hotel.in");
    forgetMetaSignup();

    expect(metaSignupAlreadySent("owner@hotel.in")).toBe(false);
  });

  it("does nothing without an account", () => {
    trackMetaAccountCreated(null);
    expect(window.fbq).not.toHaveBeenCalled();
  });
});

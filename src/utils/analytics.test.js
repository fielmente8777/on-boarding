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
    forgetMetaSignup("owner@hotel.in");

    expect(metaSignupAlreadySent("owner@hotel.in")).toBe(false);
  });

  it("keeps each account separately, so switching accounts never counts one twice", () => {
    trackMetaAccountCreated("first@hotel.in");
    trackMetaAccountCreated("second@hotel.in");
    trackMetaAccountCreated("first@hotel.in");

    expect(window.fbq).toHaveBeenCalledTimes(2);
    expect(buildTracking("first@hotel.in").eventId).toBe(window.fbq.mock.calls[0][3].eventID);
    expect(buildTracking("second@hotel.in").eventId).toBe(window.fbq.mock.calls[1][3].eventID);
  });

  it("does nothing without an account", () => {
    trackMetaAccountCreated(null);
    expect(window.fbq).not.toHaveBeenCalled();
  });
});

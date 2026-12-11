import { extractCredit } from "./extract";

describe("extractCredit", () => {
  it("follow: reads the follower's username, no amount", () => {
    expect(extractCredit("follow", { username: "alice" })).toEqual({
      type: "follow",
      username: "alice",
    });
  });

  it("sub: reads the subscriber's username, no amount", () => {
    expect(extractCredit("sub", { username: "bob" })).toEqual({ type: "sub", username: "bob" });
  });

  it("gift-sub: credits the gifter with the number of subs gifted", () => {
    expect(extractCredit("gift-sub", { gifterUsername: "carol", subCount: 5 })).toEqual({
      type: "gift-sub",
      username: "carol",
      amount: 5,
    });
  });

  it("gift-sub: falls back to username and a count of 1", () => {
    expect(extractCredit("gift-sub", { username: "dave" })).toEqual({
      type: "gift-sub",
      username: "dave",
      amount: 1,
    });
  });

  // community-subs-gifted carries both gifterUsername (display) and username (login); prefer display.
  it("gift-sub: prefers the gifter's display name over the login", () => {
    expect(
      extractCredit("gift-sub", { gifterUsername: "Carol", username: "carol_login", subCount: 3 }),
    ).toEqual({ type: "gift-sub", username: "Carol", amount: 3 });
  });

  // A single subs-gifted has no subCount, so the gift counts as 1.
  it("gift-sub: a single gift (no subCount) counts as 1", () => {
    expect(extractCredit("gift-sub", { gifterUsername: "Carol" })).toEqual({
      type: "gift-sub",
      username: "Carol",
      amount: 1,
    });
  });

  it("cheer: reads username and bits", () => {
    expect(extractCredit("cheer", { username: "erin", bits: 250 })).toEqual({
      type: "cheer",
      username: "erin",
      amount: 250,
    });
  });

  it("raid: reads the raider's username and viewer count", () => {
    expect(extractCredit("raid", { username: "frank", viewerCount: 42 })).toEqual({
      type: "raid",
      username: "frank",
      amount: 42,
    });
  });

  it("mod: reads username, no amount", () => {
    expect(extractCredit("mod", { username: "grace" })).toEqual({ type: "mod", username: "grace" });
  });

  it("vip: reads username, no amount", () => {
    expect(extractCredit("vip", { username: "heidi" })).toEqual({ type: "vip", username: "heidi" });
  });

  it("returns null when no username is present", () => {
    expect(extractCredit("follow", {})).toBeNull();
  });

  it("coerces numeric strings in amount fields", () => {
    expect(extractCredit("cheer", { username: "ivan", bits: "100" })).toEqual({
      type: "cheer",
      username: "ivan",
      amount: 100,
    });
  });

  it("watch-streak: credits the viewer with their streak count", () => {
    expect(
      extractCredit("watch-streak", {
        userDisplayName: "Alice",
        username: "alice",
        streakCount: 12,
      }),
    ).toEqual({ type: "watch-streak", username: "Alice", amount: 12 });
  });

  it("watch-streak: falls back to the login when no display name", () => {
    expect(extractCredit("watch-streak", { username: "bob", streakCount: 3 })).toEqual({
      type: "watch-streak",
      username: "bob",
      amount: 3,
    });
  });

  it("watch-streak: no streakCount → name only", () => {
    expect(extractCredit("watch-streak", { userDisplayName: "Cara" })).toEqual({
      type: "watch-streak",
      username: "Cara",
    });
  });

  it("watch-streak: returns null when no username is present", () => {
    expect(extractCredit("watch-streak", { streakCount: 5 })).toBeNull();
  });

  // Tip/donation events (StreamElements, Streamlabs, TipeeeStream) carry the tipper in `from`.
  // Firebot fills `username` with the STREAMER's login when an event has none, so it must be ignored.
  it("tip: credits `from`, never the streamer-filled username", () => {
    expect(
      extractCredit("tip", {
        username: "the_streamer",
        from: "Skittle",
        donationAmount: 5,
        formattedDonationAmount: "$5.00",
      }),
    ).toEqual({ type: "tip", username: "Skittle", amount: 5, moneyFormat: "$#" });
  });

  it("tip: returns null without `from`, even though username is set", () => {
    expect(extractCredit("tip", { username: "the_streamer", donationAmount: 5 })).toBeNull();
  });

  it("tip: rounds the amount to cents and coerces strings", () => {
    expect(
      extractCredit("tip", { from: "a", donationAmount: "4.999", formattedDonationAmount: "$5" }),
    ).toEqual({ type: "tip", username: "a", amount: 5, moneyFormat: "$#" });
  });

  it("tip: keeps a currency written after the number", () => {
    expect(
      extractCredit("tip", { from: "a", donationAmount: 10, formattedDonationAmount: "10,00 kr" }),
    ).toEqual({ type: "tip", username: "a", amount: 10, moneyFormat: "# kr" });
  });

  // StreamElements builds its formatted amount from a symbol table; an unlisted currency gives
  // "undefined5". A number-only string (Firebot's test button) has no symbol either.
  it("tip: no usable symbol → amount without a money format", () => {
    expect(
      extractCredit("tip", { from: "a", donationAmount: 5, formattedDonationAmount: "undefined5" }),
    ).toEqual({ type: "tip", username: "a", amount: 5 });
    expect(
      extractCredit("tip", { from: "a", donationAmount: 5, formattedDonationAmount: 5 }),
    ).toEqual({ type: "tip", username: "a", amount: 5 });
  });

  it("tip: no amount → name only", () => {
    expect(extractCredit("tip", { from: "a" })).toEqual({ type: "tip", username: "a" });
  });
});

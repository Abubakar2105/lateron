const SIGNUP_PROMOTION_END_AT = Date.parse("2026-07-27T17:18:03.721Z");

export function isSignupPromotionActive(now = Date.now()) {
  return now < SIGNUP_PROMOTION_END_AT;
}

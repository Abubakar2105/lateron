export const SIGNUP_PROMOTION_CREDITS = 5;
export const SIGNUP_PROMOTION_END_AT = Date.parse("2026-07-31T12:18:03.721Z");

export function isSignupPromotionActive(now = Date.now()) {
  return now < SIGNUP_PROMOTION_END_AT;
}

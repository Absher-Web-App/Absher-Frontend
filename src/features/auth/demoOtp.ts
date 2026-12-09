/**
 * The backend runs with a fixed DEMO_OTP_CODE, so the sign-up code boxes fill themselves in with it
 * shortly after the screen opens and the code is submitted. Defaults to 123456; set
 * VITE_DEMO_OTP_CODE to another 6-digit code, or to an empty value to turn auto-fill off.
 */
const configured = (import.meta.env.VITE_DEMO_OTP_CODE ?? '123456').trim()
export const demoOtpCode = /^\d{6}$/.test(configured) ? configured : undefined

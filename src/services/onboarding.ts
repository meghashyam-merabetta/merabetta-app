import { isEmail } from "./commerce";
import { normalizePhone } from "./recipients";

export type PersonalDetails = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  gender: string;
};
export const genders = ["Female", "Male", "Other", "Prefer not to say"];
export function personalDetailsError(p: PersonalDetails, today = new Date()) {
  if (!p.firstName.trim() || !p.lastName.trim()) return "Enter your first and last name.";
  if (!/^[6-9]\d{9}$/.test(normalizePhone(p.phone))) return "Enter a valid 10-digit Indian mobile number.";
  if (!isEmail(p.email)) return "Enter a valid email address.";
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(p.dateOfBirth);
  if (!match) return "Enter your date of birth as DD/MM/YYYY.";
  const [, day, month, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  if (year < 1900 || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || date > today)
    return "Enter a valid date of birth that is not in the future.";
  if (!genders.includes(p.gender)) return "Select your gender.";
  return "";
}

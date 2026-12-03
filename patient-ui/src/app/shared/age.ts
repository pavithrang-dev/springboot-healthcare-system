/** Whole years between an ISO date (yyyy-MM-dd) and today. */
export function ageInYears(isoDate: string, today = new Date()): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  let age = today.getFullYear() - y;
  const beforeBirthday = today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d);
  if (beforeBirthday) {
    age--;
  }
  return age;
}

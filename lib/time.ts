// All dates are "YYYY-MM-DD" strings in Asia/Dhaka (UTC+6, no DST).
export const today = () => new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// Cancel deadline = 10 PM Dhaka time on the day before the meal.
export const deadline = (d: string) => Date.parse(d + "T00:00:00+06:00") - 2 * 36e5;
export const canCancel = (d: string) => Date.now() < deadline(d);
export const tk = (n: number) => "Tk " + n.toLocaleString("en-US");
export const label = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const stamp = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

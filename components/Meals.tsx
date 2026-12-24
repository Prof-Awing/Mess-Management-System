import { F, Btn } from "./ui"; import { cancelMeal } from "@/app/actions"; import { canCancel, label } from "@/lib/time";
export function DayGrid({ meals }: { meals: any[] }) {
  const chip = (m?: any) => { if (!m) return null; const t = m.type === "LUNCH" ? "Lunch" : "Dinner";
    if (m.status === "CANCELLED") return <div className="chip x">{t}<span>Cancelled</span></div>;
    if (m.collectedAt) return <div className="chip ok">{t}<span>Collected ✓</span></div>;
    if (canCancel(m.date)) return <div className="chip">{t}<F inline action={cancelMeal} confirm="Cancel this meal? Its price is credited to your account."><input type="hidden" name="id" value={m.id} /><Btn className="s bad">Cancel</Btn></F></div>;
    return <div className="chip lock">{t}<span>Locked</span></div>; };
  return <div className="days">{[...new Set(meals.map(m => m.date))].map(d => <div className="day" key={d}><h4>{label(d)}</h4>
    {chip(meals.find(m => m.date === d && m.type === "LUNCH"))}{chip(meals.find(m => m.date === d && m.type === "DINNER"))}</div>)}</div>;
}

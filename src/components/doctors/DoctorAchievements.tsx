export type DoctorAward = { doctorId: string; name: string; href: string };
export default function DoctorAchievements({
  awards,
  doctorId,
}: {
  awards: DoctorAward[];
  doctorId: string;
}) {
  const matching = awards.filter((a) => a.doctorId === doctorId);
  if (!matching.length) return null;
  return (
    <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
      <h4 className="font-bold">Awards &amp; Achievements</h4>
      {matching.map((a) => (
        <a
          key={a.href}
          href={a.href}
          className="mt-1 block font-semibold text-teal-800 underline"
        >
          {a.name}
        </a>
      ))}
    </div>
  );
}

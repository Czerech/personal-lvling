import { useApp } from "../lib/store";
import { accountLevel, dailyQuests, rankOf, roomTier, ROOMS, STAT_NAMES, statLevel, streak, bestStreak, totals, TIER_AT } from "../lib/xp";
import type { Stat } from "../lib/types";
import { CinemaRoom, DojoRoom, GymRoom, LibraryRoom, LockedRoom, MangaDefs } from "../components/House";
import { Bar } from "../components/ui";

// Dojo rośnie od Woli (streaki i questy), więc nie ma osobnej zakładki.
const ROOM_LINK: Record<string, string | undefined> = { library: "#biblioteka", gym: "#trening", cinema: "#seriale" };

export function StatusWindow() {
  const s = useApp();
  const t = totals(s);
  const lv = accountLevel(t.total);
  const r = rankOf(lv.level);
  const st = streak(s);
  return (
    <section className="status sys">
      <div className="status-top">
        <div className="rank" aria-label={`Ranga ${r.rank}`}>
          {r.rank}
        </div>
        <div className="status-main">
          <div className="status-name">
            <span>{s.profile.name}</span>
            <b>Poziom {lv.level}</b>
          </div>
          <Bar value={lv.into} max={lv.need} />
          <small>
            {lv.into} / {lv.need} XP do poziomu {lv.level + 1}
            {r.nextRank && ` · ranga ${r.nextRank} od poziomu ${r.nextAt}`}
          </small>
        </div>
      </div>
      <div className="status-nums">
        <div>
          <b>{t.wallet}</b>
          <span>XP do wydania</span>
        </div>
        <div>
          <b>{st}</b>
          <span>streak (dni)</span>
        </div>
        <div>
          <b>{bestStreak(s)}</b>
          <span>rekord streaka</span>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  const s = useApp();
  const t = totals(s);
  const lv = accountLevel(t.total).level;
  const r = rankOf(lv);
  const quests = dailyQuests(s);
  const tierOf = (stat: Stat) => roomTier(statLevel(t.byStat[stat]).level);
  const roofColor = ["#6b4a3a", "#7a4f2c", "#8f2d3a", "#2c4f8f", "#4a2c8f", "#b8902a"][Math.min(5, ["E", "D", "C", "B", "A", "S"].indexOf(r.rank))];

  const pos = [
    { x: 40, y: 170 },
    { x: 400, y: 170 },
    { x: 40, y: 390 },
    { x: 400, y: 390 },
  ];
  const order = ["library", "cinema", "gym", "dojo"];

  return (
    <div className="home">
      <StatusWindow />

      <section className="house-wrap paper">
        <svg viewBox="0 0 800 640" className="house" role="img" aria-label="Twój dom: pokoje rosną razem z poziomem">
          <MangaDefs />
          {/* linie koncentryczne w tle, jak w kadrze mangi */}
          <g opacity=".14" stroke="#14121a" strokeWidth="2">
            {Array.from({ length: 36 }, (_, i) => {
              const a = (i / 36) * Math.PI * 2;
              return <path key={i} d={`M${400 + Math.cos(a) * 330} ${330 + Math.sin(a) * 330}L${400 + Math.cos(a) * 700} ${330 + Math.sin(a) * 700}`} />;
            })}
          </g>
          {/* dach */}
          <path d="M20 176 L400 20 L780 176 Z" fill={roofColor} stroke="#14121a" strokeWidth="4" strokeLinejoin="round" />
          <path d="M20 176 L400 20 L780 176 Z" fill="url(#hatch)" opacity=".35" />
          {lv >= 10 && <rect x="600" y="60" width="40" height="70" fill="#8a5a3a" stroke="#14121a" strokeWidth="3" />}
          {lv >= 20 && (
            <g>
              <path d="M400 20V-30" stroke="#14121a" strokeWidth="4" />
              <path d="M400 -30h50l-10 14 10 14h-50z" fill="#ff5ca8" stroke="#14121a" strokeWidth="3" />
              <text x="420" y="-11" fontSize="16" fontWeight="900" fill="#fff">
                {r.rank}
              </text>
            </g>
          )}
          <circle cx="400" cy="110" r="34" fill="#f4f1ea" stroke="#14121a" strokeWidth="4" />
          <text x="400" y="124" textAnchor="middle" fontSize="40" fontWeight="900" fill="#14121a">
            {r.rank}
          </text>
          {order.map((id, i) => {
            const room = ROOMS.find((x) => x.id === id)!;
            const tier = tierOf(room.stat);
            const locked = lv < room.unlock;
            return (
              <a key={id} href={locked ? undefined : ROOM_LINK[id]} aria-label={`${room.name}, wygląd ${tier} z 5`}>
                <g transform={`translate(${pos[i].x} ${pos[i].y})`} className="room">
                  {locked ? (
                    <LockedRoom name={room.name} level={room.unlock} />
                  ) : id === "library" ? (
                    <LibraryRoom tier={tier} books={s.books} />
                  ) : id === "gym" ? (
                    <GymRoom tier={tier} />
                  ) : id === "cinema" ? (
                    <CinemaRoom tier={tier} />
                  ) : (
                    <DojoRoom tier={tier} />
                  )}
                  <rect width="360" height="220" fill="none" stroke="#14121a" strokeWidth="5" />
                  {!locked && (
                    <g transform="translate(10 10)">
                      <rect width={room.name.length * 8.6 + tier * 13 + 34} height="26" rx="4" fill="#14121a" />
                      <text x="10" y="18" fill="#f4f1ea" fontSize="14" fontWeight="700">
                        {room.name} · {"★".repeat(tier)}
                      </text>
                    </g>
                  )}
                </g>
              </a>
            );
          })}
          <rect x="40" y="610" width="720" height="16" fill="#14121a" />
        </svg>
      </section>

      <div className="home-cols">
        <section className="sys card">
          <h2>Questy dzienne</h2>
          <ul className="quests">
            {quests.map((q) => {
              const done = q.progress >= q.goal;
              return (
                <li key={q.id} className={done ? "done" : ""}>
                  <div>
                    <span>{q.title}</span>
                    <small>
                      {done ? "ukończony" : `${q.progress} / ${q.goal}`} · +{q.xp} XP [WIL]
                    </small>
                  </div>
                  <Bar value={q.progress} max={q.goal} tone={done ? "gold" : "cyan"} />
                </li>
              );
            })}
          </ul>
          <p className="muted">Questy odnawiają się o północy. Pierwsza aktywność dnia daje bonus za streak.</p>
        </section>

        <section className="sys card">
          <h2>Statystyki i pokoje</h2>
          <ul className="stats">
            {(Object.keys(STAT_NAMES) as Stat[]).map((k) => {
              const sl = statLevel(t.byStat[k]);
              const tier = roomTier(sl.level);
              const room = ROOMS.find((x) => x.stat === k)!;
              const nextTier = TIER_AT[tier];
              return (
                <li key={k}>
                  <div className="stat-head">
                    <b>
                      {k} · {STAT_NAMES[k]}
                    </b>
                    <span>poz. {sl.level}</span>
                  </div>
                  <Bar value={sl.into} max={sl.need} tone="pink" />
                  <small>
                    {room.name}: wygląd {tier}/5
                    {nextTier ? ` · ulepszenie na poz. ${nextTier} statystyki` : " · maksymalny"}
                  </small>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

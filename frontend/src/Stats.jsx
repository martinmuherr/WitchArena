import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import { CardArt } from "./Card.jsx";
import { HoverPreview } from "./Game.jsx";

const CLASS_COLORS = {
  WARRIOR: "#c0392b", SHAMAN: "#2e6fd8", ROGUE: "#555", PALADIN: "#e6b422", HUNTER: "#3fa34d",
  DRUID: "#8a5a2b", WARLOCK: "#7d3cc0", MAGE: "#4fa3e0", PRIEST: "#ddd",
};

function wrClass(wr) {
  return wr >= 55 ? "wr-good" : wr < 45 ? "wr-bad" : "";
}

// Estadísticas de la sala: winrate por clase, por carta y mazos de 12 victorias
export function Stats() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("classes");
  const [hover, setHover] = useState(null);
  const [q, setQ] = useState("");
  const [minGames, setMinGames] = useState(1);
  const [sort, setSort] = useState("games");
  useEffect(() => {
    api.get("/api/stats").then(setData).catch((e) => setError(e.message));
  }, []);
  const hoverProps = (card) => ({
    onMouseMove: (e) => setHover({ card, x: e.clientX, y: e.clientY }),
    onMouseLeave: () => setHover(null),
  });
  const cards = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return data.cards
      .filter((c) => c.games >= minGames && (!needle || (c.card.name || "").toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "winrate" ? b.winrate - a.winrate || b.games - a.games
        : sort === "played" ? b.played_pct - a.played_pct : b.games - a.games));
  }, [data, q, minGames, sort]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <div className="loading">Cargando estadísticas…</div>;
  return (
    <div className="stats panel">
      <div className="stats-head">
        <h2>Estadísticas de la sala</h2>
        <span className="hint">{data.total_games} partidas registradas</span>
      </div>
      <div className="subtabs">
        <button className={tab === "classes" ? "on" : ""} onClick={() => setTab("classes")}>Clases</button>
        <button className={tab === "cards" ? "on" : ""} onClick={() => setTab("cards")}>Cartas</button>
        <button className={tab === "decks" ? "on" : ""} onClick={() => setTab("decks")}>Mazos de 12 victorias</button>
      </div>

      {tab === "classes" && (
        data.classes.length === 0 ? <p className="hint">Todavía no hay partidas terminadas en esta sala.</p> : (
          <div className="class-stats">
            {data.classes.map((c) => (
              <div key={c.key} className="class-row">
                <span className="cr-name" style={{ color: CLASS_COLORS[c.key] }}>{c.name}</span>
                <div className="cr-bar"><div style={{ width: c.winrate + "%", background: CLASS_COLORS[c.key] }} /></div>
                <span className={"cr-wr " + wrClass(c.winrate)}>{c.winrate}%</span>
                <span className="hint">{c.wins}V / {c.games - c.wins}D</span>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "cards" && (
        <>
          <div className="stats-filters">
            <input placeholder="Buscar carta…" value={q} onChange={(e) => setQ(e.target.value)} />
            <label>Mín. partidas <input type="number" min="1" value={minGames} onChange={(e) => setMinGames(Math.max(1, +e.target.value || 1))} /></label>
            <label>Ordenar
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="games">Más jugadas</option>
                <option value="winrate">Winrate</option>
                <option value="played">% de partidas en que se juega</option>
              </select>
            </label>
          </div>
          {cards.length === 0 ? <p className="hint">No hay cartas con esos filtros.</p> : (
            <table className="stats-table">
              <thead><tr><th>Carta</th><th>Partidas</th><th>Winrate</th><th>Se juega</th></tr></thead>
              <tbody>
                {cards.slice(0, 300).map((c) => (
                  <tr key={c.card.id} {...hoverProps(c.card)}>
                    <td className="st-card"><span className="st-cost">{c.card.cost}</span>
                      <CardArt id={c.card.id} icon={c.card.icon} cls={c.card.class_key} className="st-art" />{c.card.name}</td>
                    <td>{c.games}</td>
                    <td className={wrClass(c.winrate)}>{c.winrate}%</td>
                    <td>{c.played_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === "decks" && (
        data.decks.length === 0 ? <p className="hint">Nadie ha llegado todavía a 12 victorias en esta sala. ¡Sé el primero!</p> : (
          <div className="decks12">
            {data.decks.map((d) => (
              <div key={d.id} className="deck12">
                <div className="d12-head">
                  <b style={{ color: CLASS_COLORS[d.class_key] }}>{d.class}</b>
                  <span>{d.player}</span>
                  <span className="hint">{d.wins}-{d.losses} · {d.games} partidas registradas</span>
                </div>
                <ul>
                  {d.deck.map((e) => (
                    <li key={e.card.id} {...hoverProps(e.card)}>
                      <span className="st-cost">{e.card.cost}</span>
                      <span className="d12-name">{e.card.name}{e.count > 1 ? ` ×${e.count}` : ""}</span>
                      <span className="d12-usage" title="Partidas de la run en las que se jugó">
                        <i style={{ width: e.usage + "%" }} /><em>{e.usage}%</em>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )
      )}
      <HoverPreview hover={hover} />
    </div>
  );
}

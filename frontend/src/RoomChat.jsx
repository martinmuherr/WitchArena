import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "./api.js";

// Chat de la sala (uno para la sala de 2017 y otro para la de 2018)
export function RoomChat({ compact, onNew }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState(null);
  const lastId = useRef(0);
  const box = useRef(null);
  const stick = useRef(true);
  const first = useRef(true);

  const merge = (list) => {
    if (!list.length) return;
    lastId.current = Math.max(lastId.current, list[list.length - 1].id);
    setMsgs((cur) => {
      const ids = new Set(cur.map((m) => m.id));
      return [...cur, ...list.filter((m) => !ids.has(m.id))].slice(-150);
    });
    if (!first.current && onNew) onNew(list.length);
  };
  useEffect(() => {
    let alive = true;
    const load = () => api.get(`/api/rooms/chat?after=${lastId.current}`)
      .then((r) => { if (alive) { merge(r.messages); first.current = false; } })
      .catch(() => {});
    load();
    const t = setInterval(load, 3000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  useLayoutEffect(() => {
    if (box.current && stick.current) box.current.scrollTop = box.current.scrollHeight;
  }, [msgs.length]);

  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setErr(null);
    try {
      const r = await api.post("/api/rooms/chat/send", { text: t, after: lastId.current });
      merge(r.messages);
      setText("");
      stick.current = true;
    } catch (e2) {
      setErr(e2.message);
    }
  };
  return (
    <div className={"room-chat" + (compact ? " compact" : "")}>
      <div className="chat" ref={box} onScroll={() => {
        const el = box.current;
        if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
      }}>
        {msgs.length === 0 && <div className="chat-empty">Aún no hay mensajes en esta sala</div>}
        {msgs.map((m) => (
          <div key={m.id} className="chat-msg"><b>{m.name}:</b> <span>{m.text}</span></div>
        ))}
      </div>
      <form className="chat-form" onSubmit={send}>
        <input value={text} maxLength={200} placeholder="Mensaje para toda la sala…" onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={!text.trim()}>Enviar</button>
      </form>
      {err && <div className="chat-err">{err}</div>}
    </div>
  );
}

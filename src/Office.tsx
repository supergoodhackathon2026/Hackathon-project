import { useMemo, useRef, useState, type PointerEvent } from "react";
import {
  clampWallPosition,
  COSMETIC_CATALOGUE,
  DEFAULT_EQUIPPED,
  getCosmetic,
  SAMPLE_OWNED_COSMETICS,
  SAMPLE_PLAQUES,
  type CompletionPlaque,
  type EquippedCosmetics,
  type OfficeItem,
  type WallPosition,
} from "./office";
import "./office.css";

const ITEM_LABELS: Record<OfficeItem, string> = {
  desk: "Desk", computer: "Computer", monitor: "Monitor", chair: "Chair",
  wall: "Wall", decoration: "Decor",
};
const ITEM_ORDER: OfficeItem[] = ["desk", "computer", "monitor", "chair", "wall", "decoration"];

export function Office() {
  const [tab, setTab] = useState<"room" | "catalogue" | "plaques">("room");
  const [item, setItem] = useState<OfficeItem>("desk");
  const [balance, setBalance] = useState(420);
  const [owned, setOwned] = useState<string[]>(SAMPLE_OWNED_COSMETICS);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(DEFAULT_EQUIPPED);
  const [plaques, setPlaques] = useState<CompletionPlaque[]>(SAMPLE_PLAQUES);
  const [selectedPlaque, setSelectedPlaque] = useState<string | null>("level-1");
  const wallRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number; offsetX: number; offsetY: number } | null>(null);
  const selected = plaques.find((plaque) => plaque.id === selectedPlaque);
  const cosmetics = useMemo(() => COSMETIC_CATALOGUE.filter((cosmetic) => cosmetic.item === item), [item]);
  const style = Object.fromEntries(ITEM_ORDER.map((key) => [key, getCosmetic(key, equipped[key]).swatch])) as Record<OfficeItem, string>;

  function purchaseOrEquip(id: string) {
    const cosmetic = COSMETIC_CATALOGUE.find((entry) => entry.id === id);
    if (!cosmetic) return;
    if (owned.includes(id)) {
      setEquipped((current) => ({ ...current, [cosmetic.item]: id }));
      return;
    }
    if (balance < cosmetic.price) return;
    setBalance((current) => current - cosmetic.price);
    setOwned((current) => [...current, id]);
    setEquipped((current) => ({ ...current, [cosmetic.item]: id }));
  }

  function pointerPosition(event: PointerEvent<HTMLButtonElement>, id: string) {
    const wall = wallRef.current;
    const plaque = plaques.find((entry) => entry.id === id);
    if (!wall || !plaque) return;
    const bounds = wall.getBoundingClientRect();
    const width = 14;
    const height = 18;
    const next = clampWallPosition({
      x: ((event.clientX - bounds.left) / bounds.width) * 100 - dragRef.current!.offsetX,
      y: ((event.clientY - bounds.top) / bounds.height) * 100 - dragRef.current!.offsetY,
    }, width, height);
    setPlaques((current) => current.map((entry) => entry.id === id ? { ...entry, ...next, placed: true } : entry));
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, plaque: CompletionPlaque) {
    if (!wallRef.current) return;
    const bounds = wallRef.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    dragRef.current = { id: plaque.id, pointerId: event.pointerId, offsetX: x - plaque.x, offsetY: y - plaque.y };
    setSelectedPlaque(plaque.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    pointerPosition(event, dragRef.current.id);
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function placePlaque(id: string) {
    const wall = wallRef.current;
    const plaque = plaques.find((entry) => entry.id === id);
    if (!wall || !plaque) return;
    setPlaques((current) => current.map((entry) => entry.id === id ? {
      ...entry, placed: true, ...clampWallPosition({ x: 8 + (entry.level - 1) * 17, y: 12 }),
    } : entry));
    setSelectedPlaque(id);
    setTab("room");
  }

  function removePlaque(id: string) {
    setPlaques((current) => current.map((entry) => entry.id === id ? { ...entry, placed: false } : entry));
    setSelectedPlaque(null);
  }

  return (
    <section className="office-app" aria-label="Office customization">
      <div className="office-heading">
        <div><p className="office-kicker">Personal workspace</p><h2>Office studio</h2></div>
        <div className="office-balance"><span>Sample balance</span><strong>${balance.toLocaleString("en-US")}</strong></div>
      </div>
      <nav className="office-tabs" aria-label="Office sections">
        <button aria-pressed={tab === "room"} onClick={() => setTab("room")}>My office</button>
        <button aria-pressed={tab === "catalogue"} onClick={() => setTab("catalogue")}>Cosmetic catalogue</button>
        <button aria-pressed={tab === "plaques"} onClick={() => setTab("plaques")}>Plaque collection</button>
      </nav>
      {tab === "room" && (
        <div className="office-layout">
          <div className="office-scene">
            <div className="office-wall" ref={wallRef} style={{ backgroundColor: style.wall }}>
              <div className="office-wall-light" />
              <span className="office-wall-label">CAREER MILESTONES · DRAG TO ARRANGE</span>
              {plaques.filter((plaque) => plaque.placed).map((plaque) => (
                <button key={plaque.id} className={"office-plaque" + (selectedPlaque === plaque.id ? " is-selected" : "")}
                  style={{ left: plaque.x + "%", top: plaque.y + "%" }} onClick={() => setSelectedPlaque(plaque.id)}
                  onPointerDown={(event) => startDrag(event, plaque)} onPointerMove={moveDrag} onPointerUp={endDrag}
                  onPointerCancel={endDrag} aria-label={plaque.title + " plaque, drag to move"}>
                  <span>✦</span><small>LEVEL {plaque.level}</small><strong>{plaque.title}</strong>
                </button>
              ))}
              <div className="office-shelf"><i /><i /><i /></div>
            </div>
            <div className="office-floor">
              <div className="office-desk" style={{ backgroundColor: style.desk }}>
                <div className="office-monitor" style={{ backgroundColor: style.monitor }}><div /><span /></div>
                <div className="office-computer" style={{ backgroundColor: style.computer }}><i /><i /><i /></div>
                <div className="office-decor" style={{ color: style.decoration }}>{equipped.decoration === "decor-lamp" ? "⌁" : equipped.decoration === "decor-books" ? "▤" : "♣"}</div>
                <div className="office-desk-leg left" /><div className="office-desk-leg right" />
              </div>
              <div className="office-chair" style={{ backgroundColor: style.chair }}><i /></div>
              <div className="office-rug" />
            </div>
            <div className="office-scene-caption"><span>YOUR WORKSPACE</span><span>ALL UPGRADES ARE COSMETIC</span></div>
          </div>
          <aside className="office-sidepanel">
            <p className="office-kicker">Currently equipped</p><h3>Room details</h3>
            {ITEM_ORDER.map((key) => <div className="office-equipped-row" key={key}><span><i style={{ backgroundColor: style[key] }} />{ITEM_LABELS[key]}</span><strong>{getCosmetic(key, equipped[key]).name}</strong></div>)}
            <div className="office-selection">
              <p className="office-kicker">Wall plaque</p>
              {selected?.placed ? <><strong>{selected.title}</strong><p>Level {selected.level} · drag the plaque to move it anywhere on the wall.</p><button onClick={() => removePlaque(selected.id)}>Remove from wall</button></> : <p>Select a displayed plaque or choose one from your collection.</p>}
              <button className="office-secondary" onClick={() => setTab("plaques")}>Manage collection</button>
            </div>
          </aside>
        </div>
      )}
      {tab === "catalogue" && (
        <div className="office-catalogue">
          <div className="office-item-tabs">{ITEM_ORDER.map((key) => <button key={key} aria-pressed={item === key} onClick={() => setItem(key)}>{ITEM_LABELS[key]}</button>)}</div>
          <p className="office-note">Buy a look and it equips immediately. Owned cosmetics can be equipped again at no cost. Sample wallet only; purchases are not connected to the game economy.</p>
          <div className="office-cosmetic-grid">{cosmetics.map((cosmetic) => {
            const isOwned = owned.includes(cosmetic.id);
            const isEquipped = equipped[item] === cosmetic.id;
            return <article className="office-cosmetic" key={cosmetic.id}>
              <div className="office-swatch" style={{ background: cosmetic.swatch }}><span>{cosmetic.item === "wall" ? "▥" : cosmetic.item === "decoration" ? "✦" : "◆"}</span></div>
              <div><h4>{cosmetic.name}</h4><p>{cosmetic.description}</p><small>{isOwned ? "OWNED" : "SAMPLE PRICE · $" + cosmetic.price}</small></div>
              <button disabled={isEquipped || (!isOwned && balance < cosmetic.price)} onClick={() => purchaseOrEquip(cosmetic.id)}>{isEquipped ? "Equipped" : isOwned ? "Equip" : "Buy · $" + cosmetic.price}</button>
            </article>;
          })}</div>
        </div>
      )}
      {tab === "plaques" && (
        <div className="office-plaque-library"><div><p className="office-kicker">Career achievements</p><h3>Your completion plaques</h3><p className="office-note">Each completed level has a unique plaque. Remove one from the wall without losing it, then place it again whenever you like.</p></div>
          {plaques.map((plaque) => <article className="office-library-row" key={plaque.id}><div className="office-library-medal">✦</div><div><strong>{plaque.title}</strong><p>Level {plaque.level} · Completed {plaque.completedAt}</p><small>{plaque.placed ? "DISPLAYED ON WALL" : "IN COLLECTION"}</small></div>{plaque.placed ? <button onClick={() => removePlaque(plaque.id)}>Remove</button> : <button onClick={() => placePlaque(plaque.id)}>Place on wall</button>}</article>)}
          <p className="office-integration-note">Demo data only. Level-completion awards and persistence will be supplied by the shared achievement and save interfaces.</p>
        </div>
      )}
      <p className="office-disclaimer">Office items never change investigation speed, accuracy, tool access, employee efficiency or job rewards.</p>
    </section>
  );
}

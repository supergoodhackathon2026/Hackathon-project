import {policyFor,type EconomyVersion} from "./economy/policy";
import {cosmeticCatalogue} from "./economy/adapter";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import {
  clampWallPosition,
  getCosmetic,
  type CompletionPlaque,
  type OfficeItem,
  type WallPosition,
} from "./office";
import type { OfficeAction, OfficeState } from "./office-state";
import "./workstation/scene/physical-anchors.css";
import "./office.css";

const ITEM_LABELS: Record<OfficeItem, string> = {
  desk: "Desk", computer: "Computer", monitor: "Monitor", chair: "Chair",
  wall: "Wall", decoration: "Decor",
};
const ITEM_ORDER: OfficeItem[] = ["desk", "computer", "monitor", "chair", "wall", "decoration"];

export function Office({ balance, office, act, economyVersion=1,developer=false }: { balance: number; office: OfficeState; act: (action: OfficeAction) => void; economyVersion?:EconomyVersion;developer?:boolean }) {
  const [tab, setTab] = useState<"room" | "catalogue" | "plaques">("room");
  const [item, setItem] = useState<OfficeItem>("desk");
  const { ownedCosmeticIds: owned, equipped, plaques } = office;
  const [selectedPlaque, setSelectedPlaque] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; position: WallPosition } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number; offsetX: number; offsetY: number } | null>(null);
  const selected = plaques.find((plaque) => plaque.id === selectedPlaque);
  const catalogue=useMemo(()=>cosmeticCatalogue(policyFor(economyVersion)).map(c=>developer?{...c,price:0}:c),[economyVersion,developer]);
  const cosmetics = useMemo(() => catalogue.filter((cosmetic) => cosmetic.item === item), [item,catalogue]);
  const style = Object.fromEntries(ITEM_ORDER.map((key) => [key, getCosmetic(key, equipped[key]).swatch])) as Record<OfficeItem, string>;

  function purchaseOrEquip(id: string) {
    const cosmetic = catalogue.find((entry) => entry.id === id);
    if (!cosmetic) return;
    if (owned.includes(id)) {
      act({ type: "equipCosmetic", cosmeticId: id });
      return;
    }
    if (balance < cosmetic.price) return;
    if (balance === cosmetic.price && confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    act({ type: "buyCosmetic", cosmeticId: id });
  }

  function pointerPosition(event: PointerEvent<HTMLButtonElement>): WallPosition | null {
    const wall = wallRef.current;
    const drag = dragRef.current;
    if (!wall || !drag || !wall.clientWidth || !wall.clientHeight) return null;
    const bounds = wall.getBoundingClientRect();
    return clampWallPosition({
      x: ((event.clientX - bounds.left - wall.clientLeft) / wall.clientWidth) * 100 - drag.offsetX,
      y: ((event.clientY - bounds.top - wall.clientTop) / wall.clientHeight) * 100 - drag.offsetY,
    });
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, plaque: CompletionPlaque) {
    const wall = wallRef.current;
    if (!wall || event.button !== 0 || dragRef.current || !wall.clientWidth || !wall.clientHeight) return;
    const bounds = wall.getBoundingClientRect();
    const x = ((event.clientX - bounds.left - wall.clientLeft) / wall.clientWidth) * 100;
    const y = ((event.clientY - bounds.top - wall.clientTop) / wall.clientHeight) * 100;
    dragRef.current = { id: plaque.id, pointerId: event.pointerId, offsetX: x - plaque.x, offsetY: y - plaque.y };
    setSelectedPlaque(plaque.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    const position = pointerPosition(event);
    if (position) setPreview({ id: dragRef.current.id, position });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    const position = event.type === "pointerup" ? pointerPosition(event) : null;
    dragRef.current = null;
    setPreview(null);
    if (position) act({ type: "placePlaque", plaqueId: drag.id, ...position });
  }

  function placePlaque(id: string) {
    const plaque = plaques.find((entry) => entry.id === id);
    if (!plaque) return;
    act({ type: "placePlaque", plaqueId: id, x: plaque.x, y: plaque.y });
    setSelectedPlaque(id);
    setTab("room");
  }

  function removePlaque(id: string) {
    act({ type: "removePlaque", plaqueId: id });
    setSelectedPlaque(null);
  }

  return (
    <section className="office-app" aria-label="Office customization">
      <div className="office-heading">
        <div><p className="office-kicker">Personal workspace</p><h2>Office studio</h2></div>
        <div className="office-balance"><span>Campaign balance</span><strong>${balance.toLocaleString("en-US")}</strong></div>
      </div>
      <nav className="office-tabs" aria-label="Office sections">
        <button aria-pressed={tab === "room"} onClick={() => setTab("room")}>My office</button>
        <button aria-pressed={tab === "catalogue"} onClick={() => setTab("catalogue")}>Cosmetic catalogue</button>
        <button aria-pressed={tab === "plaques"} onClick={() => setTab("plaques")}>Plaque collection</button>
      </nav>
      {tab === "room" && (
        <div className="office-layout">
          <div className="office-scene" data-desk={equipped.desk} data-monitor={equipped.monitor} data-computer={equipped.computer} data-chair={equipped.chair} data-wall={equipped.wall} data-decoration={equipped.decoration}>
            <div className="office-wall" ref={wallRef} style={{ backgroundColor: style.wall }}>
              <div className="office-wall-light" />
              {plaques.filter((plaque) => plaque.placed).map((plaque) => (
                <button key={plaque.id} className={"office-plaque" + (selectedPlaque === plaque.id ? " is-selected" : "")} data-plaque-id={plaque.id} data-level={plaque.level}
                  style={{ left: (preview?.id === plaque.id ? preview.position.x : plaque.x) + "%", top: (preview?.id === plaque.id ? preview.position.y : plaque.y) + "%" }} onClick={() => setSelectedPlaque(plaque.id)}
                  onKeyDown={event => {
                    const directions: Record<string, WallPosition> = { ArrowLeft: {x:-2,y:0}, ArrowRight:{x:2,y:0}, ArrowUp:{x:0,y:-2}, ArrowDown:{x:0,y:2} };
                    const delta = directions[event.key];
                    if (!delta) return;
                    event.preventDefault();
                    act({ type: "placePlaque", plaqueId: plaque.id, x: plaque.x + delta.x, y: plaque.y + delta.y });
                  }}
                  onPointerDown={(event) => startDrag(event, plaque)} onPointerMove={moveDrag} onPointerUp={endDrag}
                  onPointerCancel={endDrag} onLostPointerCapture={endDrag} title={plaque.title} aria-label={plaque.title + " plaque, drag or use arrow keys to move"}>
                  <span className="office-medallion" aria-hidden="true" /><small>LEVEL {plaque.level}</small><strong>{plaque.title}</strong>
                </button>
              ))}
              <div className="office-shelf"><i /><i /><i /></div>
            </div>
            <div className="office-floor">
              <div className="office-desk" style={{ backgroundColor: style.desk }}>
                <div className="office-monitor" style={{ backgroundColor: style.monitor }}><div /><span /></div>
                <div className="office-computer" style={{ backgroundColor: style.computer }}><i /><i /><i /></div>
                <div className="office-decor" aria-hidden="true" /><div className="office-keyboard" aria-hidden="true" /><div className="office-mouse" aria-hidden="true" />
                <div className="office-desk-leg left" /><div className="office-desk-leg right" /><div className="office-desk-support" aria-hidden="true" />
              </div>
              <div className="office-chair" style={{ backgroundColor: style.chair }}><i /></div>
              <div className="office-rug" />
            </div>
            <div className="office-scene-caption"><span>DRAG PLAQUES TO ARRANGE</span><span>ALL UPGRADES ARE COSMETIC</span></div>
          </div>
          <aside className="office-sidepanel">
            <p className="office-kicker">Currently equipped</p><h3>Room details</h3>
            {ITEM_ORDER.map((key) => <div className="office-equipped-row" key={key}><span><i style={{ backgroundColor: style[key] }} />{ITEM_LABELS[key]}</span><strong>{getCosmetic(key, equipped[key]).name}</strong></div>)}
            <div className="office-selection">
              <p className="office-kicker">Wall plaque</p>
              {selected?.placed ? <><strong>{selected.title}</strong><p>Level {selected.level} · drag the plaque or use arrow keys to move it within the wall.</p><button onClick={() => removePlaque(selected.id)}>Remove from wall</button></> : <p>Select a displayed plaque or choose one from your collection.</p>}
              <button className="office-secondary" onClick={() => setTab("plaques")}>Manage collection</button>
            </div>
          </aside>
        </div>
      )}
      {tab === "catalogue" && (
        <div className="office-catalogue">
          <div className="office-item-tabs">{ITEM_ORDER.map((key) => <button key={key} aria-pressed={item === key} onClick={() => setItem(key)}>{ITEM_LABELS[key]}</button>)}</div>
          <p className="office-note">Buy a look and it equips immediately. Owned cosmetics can be equipped again at no cost. Purchases use your campaign balance and never affect gameplay abilities.</p>
          <div className="office-cosmetic-grid">{cosmetics.map((cosmetic) => {
            const isOwned = owned.includes(cosmetic.id);
            const isEquipped = equipped[item] === cosmetic.id;
            return <article className="office-cosmetic" key={cosmetic.id} data-ownership={isEquipped ? "equipped" : isOwned ? "owned" : "available"}>
              <div className="office-swatch" data-cosmetic={cosmetic.id} style={{ backgroundColor: cosmetic.swatch }} aria-hidden="true"><span /></div>
              <div className="office-item-description"><div className="office-item-status"><span>{isEquipped ? "EQUIPPED · OWNED" : isOwned ? "IN INVENTORY" : "AVAILABLE"}</span></div><h4>{cosmetic.name}</h4><p>{cosmetic.description}</p><small>{isOwned ? "Equip again at no cost" : "Catalogue price · $" + cosmetic.price.toLocaleString("en-US")}</small></div>
              <button disabled={isEquipped || (!isOwned && balance < cosmetic.price)} onClick={() => purchaseOrEquip(cosmetic.id)}>{isEquipped ? "Equipped" : isOwned ? "Equip" : balance < cosmetic.price ? "Insufficient funds" : confirmId === cosmetic.id && balance === cosmetic.price ? "Confirm bankruptcy purchase" : "Buy · $" + cosmetic.price}</button>
              {confirmId === cosmetic.id && !isOwned && balance === cosmetic.price && <><p role="alert">This purchase will spend your entire balance and end the campaign.</p><button onClick={() => setConfirmId(null)}>Cancel</button></>}
            </article>;
          })}</div>
        </div>
      )}
      {tab === "plaques" && (
        <div className="office-plaque-library"><div><p className="office-kicker">Career achievements</p><h3>Your completion plaques</h3><p className="office-note">Each completed level has a unique plaque. Remove one from the wall without losing it, then place it again whenever you like.</p></div>
          {plaques.map((plaque) => <article className="office-library-row" key={plaque.id}><div className="office-library-medal" aria-hidden="true"><span /></div><div><strong>{plaque.title}</strong><p>Level {plaque.level} · Completed {plaque.completedAt}</p><small>{plaque.placed ? "DISPLAYED ON WALL" : "IN COLLECTION"}</small></div>{plaque.placed ? <button onClick={() => removePlaque(plaque.id)}>Remove</button> : <button onClick={() => placePlaque(plaque.id)}>Place on wall</button>}</article>)}
          {plaques.length === 0 && <p>No plaques yet. Complete a career level to earn one.</p>}
        </div>
      )}
      <p className="office-disclaimer">Office items never change investigation speed, accuracy, tool access, employee efficiency or job rewards.</p>
    </section>
  );
}

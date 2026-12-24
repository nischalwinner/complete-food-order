"use client";

import { type FormEvent, useState } from "react";
import { Btn, Choice, Empty, Field, Input, LoadState, MoneyInput, Pill, Sheet, Toggle, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { fromMinor, money, toMinor } from "../lib/format";
import type { Category, MenuItem, Modifier } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { activeExtras } from "./sell";
import { ViewHead } from "./view-head";

type Editing = { kind: "item"; item: MenuItem | null } | { kind: "category"; category: Category | null } | { kind: "extra"; extra: Modifier | null };

export function MenuView(): JSX.Element {
  const { restaurant } = useWorkspace();
  const { id, currency } = restaurant;
  const notice = useNotice();
  const categories = useLoad<Category[]>(`/menu/categories/${id}`);
  const items = useLoad<MenuItem[]>(`/menu/items/${id}`);
  const extras = useLoad<Modifier[]>(`/menu/modifiers/${id}`);
  const [tab, setTab] = useState<"dishes" | "extras">("dishes");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const refresh = (): void => {
    void categories.reload();
    void items.reload();
    void extras.reload();
  };
  const show = (price: number): string => money(toMinor(price, currency), currency);

  if (!categories.data || !items.data || !extras.data) {
    return <LoadState error={categories.error ?? items.error ?? extras.error} retry={refresh} what="the menu" />;
  }
  const category = categories.data.find((entry) => entry.id === categoryId) ?? categories.data[0];
  const term = search.trim().toLowerCase();
  const shown = items.data.filter((item) => (term ? item.name.toLowerCase().includes(term) : item.categoryId === category?.id));

  function setOnSale(item: MenuItem, isActive: boolean): void {
    items.setData((items.data ?? []).map((entry) => (entry.id === item.id ? { ...entry, isActive } : entry)));
    void notice
      .attempt(() => send("PUT", `/menu/items/${id}/${item.id}`, { isActive }), isActive ? `${item.name} is back on sale` : `${item.name} is sold out`)
      .then((worked) => { if (!worked) void items.reload(); });
  }

  return (
    <>
      <ViewHead title="Menu" note={`${items.data.length} dishes and drinks`}>
        <Choice label="Show" value={tab} options={[{ value: "dishes", label: "Dishes" }, { value: "extras", label: "Extras" }]} onChange={setTab} />
        {tab === "dishes" ? (
          <>
            <Btn onClick={() => setEditing({ kind: "category", category: null })}>New category</Btn>
            {category ? <Btn tone="main" onClick={() => setEditing({ kind: "item", item: null })}>New dish</Btn> : null}
          </>
        ) : <Btn tone="main" onClick={() => setEditing({ kind: "extra", extra: null })}>New extra</Btn>}
      </ViewHead>

      {tab === "extras" ? (
        <ul className="w-list">
          {extras.data.map((extra) => (
            <li key={extra.id}>
              <button type="button" className="w-list-btn" onClick={() => setEditing({ kind: "extra", extra })}>
                <div><strong>{extra.name}</strong><small>Offered with {(items.data ?? []).filter((item) => activeExtras(item).some((entry) => entry.id === extra.id)).length} dishes</small></div>
                <b>{extra.price ? `+${show(extra.price)}` : "Free"}</b>
                {extra.isActive ? null : <Pill>Off</Pill>}
              </button>
            </li>
          ))}
          {extras.data.length ? null : <Empty title="No extras yet">Extras are choices like “Add chicken”.</Empty>}
        </ul>
      ) : (
        <>
          <Input aria-label="Find a dish" placeholder="Find a dish" value={search} onChange={(event) => setSearch(event.target.value)} />
          <div className="w-cats" role="group" aria-label="Categories">
            {categories.data.map((entry) => (
              <button key={entry.id} type="button" aria-pressed={!term && entry.id === category?.id} onClick={() => { setCategoryId(entry.id); setSearch(""); }}>
                {entry.name}{entry.isActive ? "" : " (hidden)"}
              </button>
            ))}
          </div>
          {category && !term ? (
            <div className="w-section-head">
              <div><h2>{category.name}</h2>{category.description ? <p>{category.description}</p> : null}</div>
              <Btn onClick={() => setEditing({ kind: "category", category })}>Edit category</Btn>
            </div>
          ) : null}
          <ul className="w-list">
            {shown.map((item) => (
              <li key={item.id}>
                <button type="button" className="w-list-btn" onClick={() => setEditing({ kind: "item", item })}>
                  <div>
                    <strong>{item.name}</strong>
                    {item.description ? <small>{item.description}</small> : null}
                  </div>
                  {item.availableOnline ? null : <Pill>In restaurant only</Pill>}
                  <b>{show(item.price)}</b>
                </button>
                <Toggle label={item.isActive ? "On sale" : "Sold out"} checked={item.isActive} onChange={(value) => setOnSale(item, value)} />
              </li>
            ))}
          </ul>
          {shown.length === 0 ? <Empty title={term ? "No dish with that name" : category ? "No dishes here yet" : "Start with a category, such as Tacos"} /> : null}
        </>
      )}

      {editing?.kind === "item" ? (
        <ItemSheet item={editing.item} categories={categories.data} extras={extras.data} categoryId={category?.id ?? ""} onSaved={refresh} onClose={() => setEditing(null)} />
      ) : null}
      {editing?.kind === "category" ? <CategorySheet category={editing.category} next={categories.data.length} dishes={items.data.filter((item) => item.categoryId === editing.category?.id).length} onSaved={refresh} onClose={() => setEditing(null)} /> : null}
      {editing?.kind === "extra" ? <ExtraSheet extra={editing.extra} onSaved={refresh} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function RemoveButton({ onRemove }: { onRemove: () => void }): JSX.Element | null {
  const { isOwner } = useWorkspace();
  const [asking, setAsking] = useState(false);
  if (!isOwner) return null;
  return <Btn tone="danger" size="large" onClick={() => (asking ? onRemove() : setAsking(true))}>{asking ? "Tap again to delete" : "Delete"}</Btn>;
}

function useSave(onSaved: () => void, onClose: () => void): { busy: boolean; save: (action: () => Promise<unknown>, done: string) => void } {
  const notice = useNotice();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    save: (action, done) => {
      setBusy(true);
      void notice.attempt(action, done).then((worked) => {
        setBusy(false);
        if (!worked) return;
        onSaved();
        onClose();
      });
    }
  };
}

function ItemSheet({ item, categories, extras, categoryId, onSaved, onClose }: {
  item: MenuItem | null; categories: Category[]; extras: Modifier[]; categoryId: string; onSaved: () => void; onClose: () => void;
}): JSX.Element {
  const { restaurant } = useWorkspace();
  const { id, currency } = restaurant;
  const { busy, save } = useSave(onSaved, onClose);
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [category, setCategory] = useState(item?.categoryId ?? categoryId);
  const [price, setPrice] = useState(item ? toMinor(item.price, currency) : 0);
  const [online, setOnline] = useState(item?.availableOnline ?? true);
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [chosen, setChosen] = useState<string[]>(item ? activeExtras(item).map((extra) => extra.id) : []);

  function submit(event: FormEvent): void {
    event.preventDefault();
    const body = {
      name: name.trim(), description: description.trim(), categoryId: category, price: Number(fromMinor(price, currency)),
      availableOnline: online, imageUrl: imageUrl.trim(), modifierIds: chosen
    };
    save(() => (item ? send("PUT", `/menu/items/${id}/${item.id}`, body) : send("POST", `/menu/items/${id}`, body)), `${body.name} saved`);
  }

  return (
    <Sheet wide title={item ? item.name : "New dish"} onClose={onClose} footer={
      <>
        {item ? <RemoveButton onRemove={() => save(() => send("DELETE", `/menu/items/${id}/${item.id}`), `${item.name} deleted`)} /> : null}
        <Btn tone="main" size="large" type="submit" form="item-form" disabled={busy}>Save dish</Btn>
      </>
    }>
      <form id="item-form" onSubmit={submit}>
        <div className="w-cols">
          <Field label="Name"><Input required value={name} maxLength={100} onChange={(event) => setName(event.target.value)} /></Field>
          <Field label="Price"><MoneyInput required value={price} currency={currency} onChange={setPrice} /></Field>
        </div>
        <Field label="Category">
          <select className="w-input" required value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select>
        </Field>
        <Field label="Description"><textarea className="w-input" rows={3} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        {extras.length ? (
          <div className="w-field">
            <span className="w-label">Extras guests can add</span>
            <div className="w-extras">
              {extras.map((extra) => (
                <button key={extra.id} type="button" aria-pressed={chosen.includes(extra.id)} onClick={() => setChosen(chosen.includes(extra.id) ? chosen.filter((entry) => entry !== extra.id) : [...chosen, extra.id])}>
                  {extra.name}<span>{money(toMinor(extra.price, currency), currency)}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <Field label="Photo link (optional)" hint="A web address that ends in .jpg, .png or .webp."><Input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} /></Field>
        <Toggle label="Sell online" hint="Show this on your online ordering page." checked={online} onChange={setOnline} />
      </form>
    </Sheet>
  );
}

function CategorySheet({ category, next, dishes, onSaved, onClose }: { category: Category | null; next: number; dishes: number; onSaved: () => void; onClose: () => void }): JSX.Element {
  const { restaurant } = useWorkspace();
  const { busy, save } = useSave(onSaved, onClose);
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [position, setPosition] = useState(category?.sortOrder ?? next + 1);
  const [active, setActive] = useState(category?.isActive ?? true);
  const path = `/menu/categories/${restaurant.id}`;
  return (
    <Sheet title={category ? category.name : "New category"} onClose={onClose} footer={
      <>
        {category && dishes === 0 ? <RemoveButton onRemove={() => save(() => send("DELETE", `${path}/${category.id}`), `${category.name} deleted`)} /> : null}
        <Btn tone="main" size="large" disabled={busy || !name.trim()} onClick={() => {
          const body = { name: name.trim(), description: description.trim(), sortOrder: position, isActive: active };
          save(() => (category ? send("PUT", `${path}/${category.id}`, body) : send("POST", path, body)), `${body.name} saved`);
        }}>Save category</Btn>
      </>
    }>
      <Field label="Name"><Input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Description (optional)"><Input value={description} maxLength={180} onChange={(event) => setDescription(event.target.value)} /></Field>
      <Field label="Position on the menu"><Input type="number" min={0} value={position} onChange={(event) => setPosition(Math.max(0, Number(event.target.value)))} /></Field>
      <Toggle label="Show this category" checked={active} onChange={setActive} />
      {category && dishes ? <p className="w-hint">To delete this category, first move or delete its {dishes} dishes.</p> : null}
    </Sheet>
  );
}

function ExtraSheet({ extra, onSaved, onClose }: { extra: Modifier | null; onSaved: () => void; onClose: () => void }): JSX.Element {
  const { restaurant } = useWorkspace();
  const { currency } = restaurant;
  const { busy, save } = useSave(onSaved, onClose);
  const [name, setName] = useState(extra?.name ?? "");
  const [price, setPrice] = useState(extra ? toMinor(extra.price, currency) : 0);
  const [active, setActive] = useState(extra?.isActive ?? true);
  const path = `/menu/modifiers/${restaurant.id}`;
  return (
    <Sheet title={extra ? extra.name : "New extra"} onClose={onClose} footer={
      <>
        {extra ? <RemoveButton onRemove={() => save(() => send("DELETE", `${path}/${extra.id}`), `${extra.name} deleted`)} /> : null}
        <Btn tone="main" size="large" disabled={busy || !name.trim()} onClick={() => {
          const body = { name: name.trim(), price: Number(fromMinor(price, currency)), isActive: active };
          save(() => (extra ? send("PUT", `${path}/${extra.id}`, body) : send("POST", path, body)), `${body.name} saved`);
        }}>Save extra</Btn>
      </>
    }>
      <Field label="Name"><Input value={name} maxLength={80} placeholder="Add chicken" onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Price"><MoneyInput value={price} currency={currency} onChange={setPrice} /></Field>
      <Toggle label="Available" checked={active} onChange={setActive} />
    </Sheet>
  );
}

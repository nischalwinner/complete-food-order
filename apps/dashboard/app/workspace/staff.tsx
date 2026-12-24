"use client";

import { type FormEvent, useState } from "react";
import { Btn, Choice, Empty, Field, Input, LoadState, Pill, Sheet, useNotice } from "../kit/kit";
import { send } from "../lib/api";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import type { Branch } from "./settings";
import { ViewHead } from "./view-head";

type Role = "SUPER_ADMIN" | "RESTAURANT_OWNER" | "MANAGER" | "FOH" | "KITCHEN" | "DRIVER" | "CUSTOMER";
type Member = {
  id: string;
  role: Role;
  status: "INVITED" | "ACTIVE" | "SUSPENDED";
  user: { firstName: string; lastName: string; email: string };
  branch: { name: string } | null;
};
const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Platform admin", RESTAURANT_OWNER: "Owner", MANAGER: "Manager", FOH: "Front of house", KITCHEN: "Kitchen", DRIVER: "Driver", CUSTOMER: "Customer"
};
const ROLE_HINT = {
  MANAGER: "Everything except business settings.",
  FOH: "Orders, payments, bookings and tables.",
  KITCHEN: "Only the kitchen and order screens."
};

export function StaffView(): JSX.Element {
  const { restaurant, isOwner, me } = useWorkspace();
  const staff = useLoad<Member[]>(`/staff?restaurantId=${restaurant.id}`);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Member | null>(null);
  const name = (member: Member): string => `${member.user.firstName} ${member.user.lastName}`.trim() || member.user.email;
  return (
    <>
      <ViewHead title="Staff" note={isOwner ? undefined : "Only the owner can change the team."}>{isOwner ? <Btn tone="main" onClick={() => setAdding(true)}>Add person</Btn> : null}</ViewHead>
      {!staff.data ? <LoadState error={staff.error} retry={() => void staff.reload()} what="your team" /> : null}
      {staff.data?.length === 0 ? <Empty title="No team members yet" /> : null}
      <ul className="w-list">
        {staff.data?.map((member) => (
          <li key={member.id}>
            <button type="button" className="w-list-btn" disabled={!isOwner || member.role === "RESTAURANT_OWNER" || member.user.email === me.email} onClick={() => setOpen(member)}>
              <span className="w-avatar" aria-hidden="true">{name(member).split(/\s+/).map((part) => part.charAt(0)).slice(0, 2).join("")}</span>
              <div><strong>{name(member)}</strong><small>{member.user.email}{member.branch ? `, ${member.branch.name}` : ""}</small></div>
              <span>{ROLE_LABEL[member.role]}</span>
              {member.status === "ACTIVE" ? <Pill tone="green">Active</Pill> : <Pill tone="amber">{member.status === "INVITED" ? "Invited" : "Paused"}</Pill>}
            </button>
          </li>
        ))}
      </ul>
      {adding ? <AddPerson onAdded={() => void staff.reload()} onClose={() => setAdding(false)} /> : null}
      {open ? <PersonSheet member={open} name={name(open)} onChanged={() => void staff.reload()} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function PersonSheet({ member, name, onChanged, onClose }: { member: Member; name: string; onChanged: () => void; onClose: () => void }): JSX.Element {
  const notice = useNotice();
  const [asking, setAsking] = useState(false);
  const run = (action: () => Promise<unknown>, done: string): void => void notice.attempt(action, done).then((worked) => {
    if (!worked) return;
    onChanged();
    onClose();
  });
  const active = member.status === "ACTIVE";
  return (
    <Sheet title={name} onClose={onClose}>
      <p>{ROLE_LABEL[member.role]}, {member.user.email}{member.branch ? `, ${member.branch.name}` : ""}</p>
      <div className="w-big-buttons">
        <Btn size="large" onClick={() => run(() => send("PUT", `/staff/${member.id}`, { status: active ? "SUSPENDED" : "ACTIVE" }), active ? `${name}'s access is paused` : `${name} can sign in to this restaurant`)}>{active ? "Pause access" : "Give access"}</Btn>
        <Btn tone="danger" size="large" onClick={() => (asking ? run(() => send("DELETE", `/staff/${member.id}`), `${name} removed`) : setAsking(true))}>{asking ? "Tap again to remove" : "Remove from team"}</Btn>
      </div>
    </Sheet>
  );
}

function AddPerson({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const branches = useLoad<Branch[]>("/branches");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<keyof typeof ROLE_HINT>("FOH");
  const [branchId, setBranchId] = useState("");
  const [busy, setBusy] = useState(false);
  const own = branches.data?.filter((branch) => branch.restaurantId === restaurant.id) ?? [];

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    const worked = await notice.attempt(() => send("POST", `/staff/${restaurant.id}/members`, {
      firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), role,
      ...(password ? { password } : {}), ...(branchId ? { branchId } : {})
    }), `${firstName.trim()} can sign in now`);
    setBusy(false);
    if (!worked) return;
    onAdded();
    onClose();
  }

  return (
    <Sheet title="Add person" onClose={onClose} footer={<Btn tone="main" size="large" wide type="submit" form="person-form" disabled={busy}>Add to team</Btn>}>
      <form id="person-form" onSubmit={(event) => void submit(event)}>
        <div className="w-cols">
          <Field label="First name"><Input required maxLength={60} autoComplete="off" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></Field>
          <Field label="Last name"><Input maxLength={60} autoComplete="off" value={lastName} onChange={(event) => setLastName(event.target.value)} /></Field>
        </div>
        <Field label="Email"><Input required type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <div className="w-field">
          <span className="w-label">Role</span>
          <Choice label="Role" value={role} options={(Object.keys(ROLE_HINT) as Array<keyof typeof ROLE_HINT>).map((value) => ({ value, label: ROLE_LABEL[value] }))} onChange={setRole} />
          <span className="w-hint">{ROLE_HINT[role]}</span>
        </div>
        {own.length > 1 ? (
          <Field label="Branch"><select className="w-input" value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="">All branches</option>{own.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></Field>
        ) : null}
        <Field label="Starting password" hint="At least 8 characters. Tell them in person. Leave empty if they already have an account."><Input type="text" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
      </form>
    </Sheet>
  );
}

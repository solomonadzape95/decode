import type { CSSProperties } from "react";
import type { Contact } from "../types";
import { Avatar } from "./Avatar";
import "../contact.css";

export interface ContactRequestCopy {
  kicker: string;
  note: string;
  addLabel: string;
  dismissLabel: string;
}

export function ContactRequest({
  contact,
  copy,
  onAdd,
  onDismiss
}: {
  contact: Contact;
  copy: ContactRequestCopy;
  onAdd: () => void;
  onDismiss: () => void;
}) {
  const kickerParts = copy.kicker.split("/");
  const stamp =
    kickerParts.length > 1
      ? kickerParts.slice(1).join("/").trim()
      : copy.kicker;

  return (
    <article
      className="contact-request"
      aria-label={`Contact request from ${contact.name}`}
      style={{ "--contact": contact.color } as CSSProperties}
    >
      <header className="contact-request-head">
        <span className="contact-request-status">
          <i aria-hidden="true" />
          CONTACT REQUEST
        </span>
        <span className="contact-request-kicker">{stamp}</span>
      </header>

      <div className="contact-request-body">
        <Avatar
          src={`/art/avatars/notionists/${contact.id}.svg`}
          initials={contact.initials}
          size={44}
        />
        <div className="contact-request-id">
          <h3>
            {contact.name}
            <span className="contact-request-ext">EXTERNAL</span>
          </h3>
          <p>{contact.role}</p>
        </div>
      </div>

      <p className="contact-request-opener">{contact.opener}</p>
      <p className="contact-request-note">{copy.note}</p>

      <div className="contact-request-actions">
        <button
          type="button"
          className="contact-request-add"
          onClick={onAdd}
        >
          {copy.addLabel}
        </button>
        <button
          type="button"
          className="contact-request-dismiss"
          onClick={onDismiss}
        >
          {copy.dismissLabel}
        </button>
      </div>

      <span className="contact-request-foot">
        EXTERNAL · NOT A SUSPECT · WILL SEE THE PINNED EXHIBITS
      </span>
    </article>
  );
}

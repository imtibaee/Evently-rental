"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Send, UserRound } from "lucide-react";
import { SectionHead, Empty, dateText } from "./Shared";
import type { Action } from "./types";

export function MessagesPanel({ user, contacts, act, selectedId, setSelectedId }: {
  user: any; contacts: any[]; act: Action; selectedId?: string; setSelectedId?: (id: string) => void;
}) {
 
const [messageContacts, setMessageContacts] = useState<any[]>([]);

useEffect(() => {
  let cancelled = false;

  const loadContacts = async () => {
    try {
      const response = await fetch("/api/messages", { cache: "no-store" });
      const result = await response.json();

      if (!cancelled && response.ok) {
        const found = (result.messages || []).map((message: any) =>
          message.senderId === user.id ? message.recipient : message.sender
        );

        setMessageContacts(found.filter(Boolean));
      }
    } catch (error) {
      console.error("Could not load message contacts:", error);
    }
  };

  void loadContacts();

  const interval = window.setInterval(() => {
    void loadContacts();
  }, 8000);

  return () => {
    cancelled = true;
    window.clearInterval(interval);
  };
}, [user.id]);

const uniqueContacts = useMemo(() => {
  const seen = new Set<string>();

  return [...contacts, ...messageContacts].filter(
    (contact) =>
      contact?.id &&
      contact.id !== user.id &&
      !seen.has(contact.id) &&
      seen.add(contact.id)
  );
}, [contacts, messageContacts, user.id]);
  const [current, setCurrent] = useState(selectedId || "");
  const [messages, setMessages] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => { if (selectedId) setCurrent(selectedId); }, [selectedId]);
  useEffect(() => {
    if (!current) { setMessages([]); return; }
    let cancelled = false;
    const load = async () => {
      const response = await fetch(`/api/messages?with=${encodeURIComponent(current)}`, { cache: "no-store" });
      const result = await response.json();
      if (!cancelled && response.ok) setMessages(result.messages || []);
    };
    void load();
    const interval = window.setInterval(() => void load(), 8000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [current]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!current || !content.trim()) return;
    setSending(true);
    try {
      await act("/api/messages", "POST", { recipientId: current, content: content.trim() }, "Message sent.");
      setContent("");
      const response = await fetch(`/api/messages?with=${encodeURIComponent(current)}`, { cache: "no-store" });
      const result = await response.json();
      setMessages(result.messages || []);
    } finally { setSending(false); }
  };

  return <>
    <SectionHead title="Messages" subtitle="Chat directly with customers and suppliers. Conversations are stored in the shared database."/>
    {uniqueContacts.length ? <div className="messages-layout">
      <div className="contact-list">{uniqueContacts.map((contact) => <button key={contact.id} className={`contact-item ${current === contact.id ? "selected" : ""}`} onClick={() => { setCurrent(contact.id); setSelectedId?.(contact.id); }}>
        <span className="contact-avatar"><UserRound size={17}/></span><span><strong>{contact.name}</strong><small>{contact.role || (user.role === "CUSTOMER" ? "Supplier" : "Customer")}</small></span>
      </button>)}</div>
      <div className="chat-panel">
        {current ? <>
          <div className="chat-header"><div className="contact-avatar"><MessageCircle size={17}/></div><strong>{uniqueContacts.find((item) => item.id === current)?.name || "Conversation"}</strong></div>
          <div className="chat-messages">{messages.length ? messages.map((message) => <div className={`chat-bubble-row ${message.senderId === user.id ? "mine" : "theirs"}`} key={message.id}>
            <div className="chat-bubble"><p>{message.content}</p><small>{new Date(message.createdAt).toLocaleString()}</small></div>
          </div>) : <div className="chat-empty">No messages yet. Start the conversation.</div>}</div>
          <form className="chat-compose" onSubmit={send}><input value={content} onChange={(event) => setContent(event.target.value)} placeholder="Write a message…" maxLength={2000}/><button className="button button-primary" type="submit" disabled={!content.trim() || sending}><Send size={16}/><span>Send</span></button></form>
        </> : <div className="chat-empty">Choose a contact to open the conversation.</div>}
      </div>
    </div> : <Empty title="No conversations yet" description="A conversation appears here when a customer or supplier contacts you."/>}
  </>;
}

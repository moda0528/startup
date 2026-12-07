import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { shortCourse } from '../data.js';

export default function Chat({ user, sessions, messages, onSend, onLoadMessages, onReceive }) {
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [live, setLive] = useState(false);
  const socketRef = useRef(null);
  const mine = user ? sessions.filter((session) => session.members.includes(user.email)) : [];
  const selectedId = params.get('session');
  const active = mine.find((session) => session.id === selectedId) || mine[0];
  const activeId = active?.id;
  const conversation = active ? messages[active.id] || [] : [];

  useEffect(() => {
    if (!activeId || !user?.email) return undefined;
    let mounted = true;
    let connection;
    let retryTimer;
    let retries = 0;
    let subscribed = false;
    setLive(false);
    setLoadError('');

    // Load existing history from MongoDB; the socket receives subsequent updates.
    const refresh = () => onLoadMessages(activeId)
      .then(() => { if (mounted) setLoadError(''); })
      .catch((error) => { if (mounted) setLoadError(error.message); });
    refresh();

    function connect() {
      if (!mounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws/chat`);
      connection = socket;
      socketRef.current = socket;
      subscribed = false;

      socket.onopen = () => {
        retries = 0;
        socket.send(JSON.stringify({ type: 'subscribe', sessionId: activeId }));
      };
      socket.onmessage = (messageEvent) => {
        if (!mounted) return;
        let event;
        try { event = JSON.parse(messageEvent.data); } catch { return; }
        if (event.type === 'subscribed' && event.sessionId === activeId) {
          subscribed = true;
          setLive(true);
          setLoadError('');
          // Fetch again to catch any messages posted during connection setup.
          refresh();
        } else if (event.type === 'chat' && event.sessionId === activeId && event.message) {
          onReceive(activeId, event.message);
        } else if (event.type === 'error') {
          setLoadError(event.message || 'Chat connection error');
        }
      };
      socket.onclose = () => {
        subscribed = false;
        if (socketRef.current === socket) socketRef.current = null;
        if (!mounted) return;
        setLive(false);
        // Resume automatically if the server restarts or the connection drops.
        retries += 1;
        retryTimer = setTimeout(connect, Math.min(10000, 1000 * 2 ** Math.min(retries, 4)));
      };
      socket.onerror = () => { if (mounted) setLive(false); };
    }
    connect();

    // HTTP remains a fallback while WebSocket is unavailable.
    const backupTimer = setInterval(() => {
      if (!subscribed) refresh();
    }, 10000);
    return () => {
      mounted = false;
      clearTimeout(retryTimer);
      clearInterval(backupTimer);
      socketRef.current = null;
      if (connection) connection.close();
    };
  }, [activeId, user?.email, onLoadMessages, onReceive]);

  async function send(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!activeId || !text || busy) return;
    setBusy(true);
    try {
      const socket = socketRef.current;
      if (live && socket?.readyState === WebSocket.OPEN) {
        // Send the actual chat data over WebSocket; server saves to MongoDB.
        socket.send(JSON.stringify({ type: 'chat', sessionId: activeId, text }));
        setDraft('');
      } else {
        // Fallback to existing Express API if the socket is reconnecting.
        const success = await onSend(activeId, text);
        if (success) setDraft('');
      }
    } finally { setBusy(false); }
  }

  if (!user) return <main><h2>Study Group Chat</h2><p><Link to="/">Log in</Link> to chat with your study groups.</p></main>;
  if (!active) return <main><h2>Study Group Chat</h2><p>Join a session from the <Link to="/dashboard">Dashboard</Link> to start chatting.</p></main>;

  return (
    <main>
      <section>
        <h2>Study Group Chat</h2>
        <label htmlFor="group-select">Your study group: </label>{' '}
        <select id="group-select" value={active.id} onChange={(event) => { setParams({ session: event.target.value }); setDraft(''); }}>
          {mine.map((session) => <option value={session.id} key={session.id}>{shortCourse(session.course)} — {session.location}</option>)}
        </select>
        <h3>{active.course}</h3>
        <p>{active.location} Study Group</p>
      </section>
      <section>
        <h3>Messages</h3>
        <p role="status" className="small text-muted">{live ? '● Live — messages arrive instantly' : 'Connecting to live chat… HTTP fallback available'}</p>
        {loadError && <p role="alert" className="text-danger">{loadError}</p>}
        <div className="messages" role="log" aria-label="Chat messages" aria-live="polite">
          {conversation.length === 0 && <p>No messages yet. Say hello!</p>}
          {conversation.map((message) => (
            <p key={message.id} className={message.from === user.email ? 'my-message' : ''}>
              <strong>{message.from === user.email ? 'Me' : message.from}:</strong> {message.text}
            </p>
          ))}
        </div>
        <form className="chat-form" onSubmit={send}>
          <label htmlFor="message">Message:</label>
          <input id="message" type="text" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type a message..." maxLength={500} required />
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
        </form>
      </section>
      <section>
        <h3>Group Members ({active.members.length})</h3>
        <ul className="member-list">
          {active.members.map((member) => (
            <li key={member}>{member === user.email ? `${user.name} (you)` : member.split('@')[0]}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

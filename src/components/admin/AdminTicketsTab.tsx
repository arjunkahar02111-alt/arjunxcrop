import { useState } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import { api, type ApiTicket } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/format';

export function AdminTicketsTab({
  tickets,
  setTickets,
}: {
  tickets: ApiTicket[];
  setTickets: React.Dispatch<React.SetStateAction<ApiTicket[]>>;
}) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | ApiTicket['status']>('all');
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = tickets.filter((t) => filter === 'all' || t.status === filter);

  const handleReply = async (ticket: ApiTicket, nextStatus?: ApiTicket['status']) => {
    const reply = (draftReplies[ticket.id] ?? ticket.adminReply ?? '').trim();
    setBusyId(ticket.id);
    try {
      const res = await api.admin.updateTicket(ticket.id, {
        status: nextStatus || (reply ? 'replied' : ticket.status),
        adminReply: reply || undefined,
      });
      setTickets((prev) => prev.map((x) => (x.id === ticket.id ? res.ticket : x)));
      setDraftReplies((prev) => ({ ...prev, [ticket.id]: '' }));
      showToast({
        title: `Ticket ${ticket.ticketNumber} updated`,
        description: reply ? 'Reply saved & user notified.' : `Marked ${res.ticket.status}.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update ticket.',
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="blaze-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-4 w-4 text-red-400" />
          <h2 className="text-sm font-bold text-white">Support Tickets &amp; Quote Requests</h2>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
            {visible.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {(['all', 'open', 'replied', 'closed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                'rounded-full px-3 py-1 text-[11px] font-semibold capitalize transition',
                filter === s
                  ? 'bg-red-500/22 text-white ring-1 ring-red-500/45'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="blaze-glass rounded-3xl px-5 py-14 text-center text-xs text-zinc-500">
          No tickets match this filter. Inquiries submitted from /contact appear here instantly.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((t) => (
            <div key={t.id} className="blaze-glass rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-300">
                      {t.ticketNumber}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] text-zinc-300 uppercase">
                      {t.category.replace('_', ' ')}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase',
                        t.status === 'replied'
                          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35'
                          : t.status === 'closed'
                            ? 'bg-zinc-500/20 text-zinc-400'
                            : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                      )}
                    >
                      {t.status}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-white">{t.subject}</h3>
                  <p className="text-[11px] text-zinc-400">
                    {t.name} ({t.email})
                    {t.budgetOrOrder ? ` · Ref: ${t.budgetOrOrder}` : ''} ·{' '}
                    {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>

                {t.status !== 'closed' && (
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => void handleReply(t, 'closed')}
                    className="rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-zinc-300 hover:border-red-500/45 hover:text-white"
                  >
                    Close
                  </button>
                )}
              </div>

              <p className="mt-3 rounded-xl border border-white/[0.06] bg-black/35 p-3 text-xs leading-relaxed whitespace-pre-line text-zinc-200">
                {t.message}
              </p>

              {t.adminReply && (
                <div className="mt-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3 text-xs text-emerald-100">
                  <p className="font-mono text-[10px] font-bold text-emerald-400 uppercase">
                    Sent Reply · {t.repliedBy}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{t.adminReply}</p>
                </div>
              )}

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={draftReplies[t.id] ?? ''}
                  onChange={(e) =>
                    setDraftReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Write a reply (auto-notifies user's bell inbox)..."
                  className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-500/60"
                />
                <button
                  type="button"
                  disabled={busyId === t.id || !(draftReplies[t.id] || '').trim()}
                  onClick={() => void handleReply(t, 'replied')}
                  className="btn-crimson inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { supabase } from './supabaseClient.js';

/**
 * Invokes the Supabase Edge Function `send-ticket-email` for key milestone alerts.
 * Fails gracefully (non-blocking) if email secrets or edge functions are not configured.
 */
export async function sendTicketEmailAlert({
  type,
  ticketId,
  title,
  department,
  note,
  recipientEmail,
}) {
  try {
    await supabase.functions.invoke('send-ticket-email', {
      body: {
        type, // 'assigned' | 'comment' | 'resolved'
        ticketId,
        title,
        department,
        note,
        recipientEmail,
        portalUrl:
          typeof window !== 'undefined'
            ? `${window.location.origin}/my-complaints`
            : '/my-complaints',
      },
    });
  } catch {
    // Graceful non-blocking fallback when email provider is not configured
  }
}

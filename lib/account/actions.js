import "server-only";
import {
  repairBookSchema, repairCancelSchema, reviewDeleteSchema, reviewSaveSchema, ticketCloseSchema, ticketCreateSchema,
  ticketReplySchema, tradeInRespondSchema, tradeInSchema,
} from "@/lib/validations/account";
import {
  bookRepair, cancelRepair, closeTicket, createTicket, deleteReview, replyTicket, respondTradeIn, saveReview, submitTradeIn,
} from "@/services/server/account";

// action naam -> { schema, limit/min, run(uid, user, input) }. `user` = verified token claims.
const who = (u) => ({ displayName: u.name ?? "", email: u.email ?? "" });

export const ACCOUNT_ACTIONS = {
  "review-save": { schema: reviewSaveSchema, limit: 6, run: (uid, u, d) => saveReview(uid, who(u), d) },
  "review-delete": { schema: reviewDeleteSchema, limit: 10, run: (uid, u, d) => deleteReview(uid, d.productId) },
  "ticket-create": { schema: ticketCreateSchema, limit: 4, run: (uid, u, d) => createTicket(uid, who(u), d) },
  "ticket-reply": { schema: ticketReplySchema, limit: 10, run: (uid, u, d) => replyTicket(uid, d) },
  "ticket-close": { schema: ticketCloseSchema, limit: 10, run: (uid, u, d) => closeTicket(uid, d) },
  "repair-book": { schema: repairBookSchema, limit: 4, run: (uid, u, d) => bookRepair(uid, d) },
  "repair-cancel": { schema: repairCancelSchema, limit: 10, run: (uid, u, d) => cancelRepair(uid, d) },
  "tradein-submit": { schema: tradeInSchema, limit: 4, run: (uid, u, d) => submitTradeIn(uid, d) },
  "tradein-respond": { schema: tradeInRespondSchema, limit: 10, run: (uid, u, d) => respondTradeIn(uid, d) },
};

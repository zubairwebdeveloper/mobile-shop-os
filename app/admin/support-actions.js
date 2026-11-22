"use server";

import { z } from "zod";
import { runAdminAction } from "@/lib/admin/run-action";
import { reviewModerateSchema, staffReplySchema, tradeInAdminSchema, tradeInOfferSchema } from "@/lib/validations/account";
import {
  makeTradeInOffer, moderateReview, staffCloseTicket, staffReplyTicket, updateTradeInStatus,
} from "@/services/server/support-data";

const guard = (permission, action, schema, input, fn) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  return runAdminAction(permission, action, () => fn(parsed.data), parsed.data);
};

export const replyTicketAction = async (input) => guard("support.manage", "ticket.reply", staffReplySchema, input, staffReplyTicket);
export const closeTicketAction = async (input) => guard("support.manage", "ticket.close", z.object({ ticketId: z.string().min(1).max(128) }), input, (d) => staffCloseTicket(d.ticketId));
export const tradeInOfferAction = async (input) => guard("tradeins.manage", "tradein.offer", tradeInOfferSchema, input, makeTradeInOffer);
export const tradeInStatusAction = async (input) => guard("tradeins.manage", "tradein.status", tradeInAdminSchema, input, updateTradeInStatus);
export const moderateReviewAction = async (input) => guard("reviews.moderate", "review.moderate", reviewModerateSchema, input, moderateReview);

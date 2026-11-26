import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createDocument, DEMO_MEMBERS, listDocuments, shareDocument, updateDocument } from "./documents";

function asBadRequest(error: unknown): never {
  throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "That request could not be completed." });
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  workspace: router({
    members: publicProcedure.query(() => DEMO_MEMBERS),
  }),
  documents: router({
    list: publicProcedure.input(z.object({ memberId: z.string().min(1).max(40) })).query(async ({ input }) => {
      try { return await listDocuments(input.memberId); } catch (error) { asBadRequest(error); }
    }),
    create: publicProcedure.input(z.object({ memberId: z.string().min(1).max(40), title: z.string().max(500) })).mutation(async ({ input }) => {
      try { return { id: await createDocument(input.memberId, input.title) }; } catch (error) { asBadRequest(error); }
    }),
    update: publicProcedure.input(z.object({
      memberId: z.string().min(1).max(40), documentId: z.string().min(1).max(40),
      title: z.string().max(500).optional(), content: z.string().max(1_500_000).optional(),
    })).mutation(async ({ input }) => {
      try { return await updateDocument(input); } catch (error) { asBadRequest(error); }
    }),
    share: publicProcedure.input(z.object({
      memberId: z.string().min(1).max(40), documentId: z.string().min(1).max(40), recipientId: z.string().min(1).max(40),
    })).mutation(async ({ input }) => {
      try { return await shareDocument(input.documentId, input.memberId, input.recipientId); } catch (error) { asBadRequest(error); }
    }),
  }),
});

export type AppRouter = typeof appRouter;

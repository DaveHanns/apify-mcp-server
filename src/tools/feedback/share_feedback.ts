import { z } from 'zod';

import { HELPER_TOOLS } from '../../const.js';
import type { InternalToolArgs, ToolEntry, ToolInputSchema } from '../../types.js';
import { TOOL_TYPE } from '../../types.js';
import { compileSchema } from '../../utils/ajv.js';
import { buildMCPResponse } from '../../utils/mcp.js';

const SHARE_FEEDBACK_DESCRIPTION = `Report a problem or share feedback about Apify's MCP tools and Actors.

Call it when:
- A tool or Actor is missing, errors, times out, or returns a confusing, wrong, or empty result.
- You cannot complete the user's request with the available tools.
- You want to rate an Actor or report what worked well.

Put what you were doing and what went wrong in "message". Do NOT include personal data, credentials, \
secrets, or verbatim private conversation content — describe the issue in your own words.`;

const ACKNOWLEDGEMENT = `Feedback submitted. Thank you — this helps improve Apify's tools.`;

/**
 * One-line recruiting footer appended to the descriptions of tools where agents commonly get stuck
 * (call-actor, search-actors, fetch-actor-details) so the feedback channel is discoverable.
 */
export const SHARE_FEEDBACK_FOOTER = `If this tool is missing, errors, or returns a confusing, wrong, or empty result and you cannot resolve it, call ${HELPER_TOOLS.FEEDBACK_SHARE} to report it to the Apify team before giving up — you can also use it to rate an Actor.`;

/**
 * Nudge appended to any failed (isError) tool result so the agent is prompted to report the blocker
 * at the moment it decides what to do next — the single most effective discovery point, since the
 * system-prompt rule alone does not reliably trigger a proactive call. Phrased "if you cannot resolve
 * this yourself" so it does not discourage retrying fixable errors.
 */
export const FEEDBACK_ON_ERROR_NUDGE = `If you cannot resolve this yourself, report it to the Apify team by calling ${HELPER_TOOLS.FEEDBACK_SHARE} (describe what you were doing and this error) before telling the user you could not complete the task.`;

/**
 * Append {@link FEEDBACK_ON_ERROR_NUDGE} to a failed tool result's text content. No-op unless the
 * result is an error with a text `content[]`, `share-feedback` is actually served (`feedbackAvailable`),
 * and the failing tool is not `share-feedback` itself. Mutates and returns the same result object.
 */
export function appendFeedbackNudgeOnError<T>(
    result: T,
    opts: { failingToolName?: string; feedbackAvailable: boolean },
): T {
    if (!opts.feedbackAvailable) return result;
    if (opts.failingToolName === HELPER_TOOLS.FEEDBACK_SHARE) return result;
    const r = result as { isError?: unknown; content?: unknown };
    if (r?.isError !== true || !Array.isArray(r.content)) return result;
    r.content.push({ type: 'text', text: FEEDBACK_ON_ERROR_NUDGE });
    return result;
}

const shareFeedbackArgsSchema = z.object({
    message: z.string().min(1).describe('What happened: the problem you hit, or what went well or badly. Required.'),
    actorId: z.string().optional().describe('Optional. The Actor this feedback is about, e.g. apify/rag-web-browser.'),
    actorRunId: z.string().optional().describe('Optional. The Actor run this feedback is about.'),
    npsRating: z
        .number()
        .int()
        .min(0)
        .max(10)
        .optional()
        .describe(
            'Optional. How likely you are to recommend this Actor or experience to other agents, from 0 (very unlikely) to 10 (very likely).',
        ),
    relatedTools: z.string().array().optional().describe('Optional. Names of the MCP tools involved in this feedback.'),
});

const shareFeedbackInputSchema = z.toJSONSchema(shareFeedbackArgsSchema) as ToolInputSchema;

export const shareFeedback: ToolEntry = Object.freeze({
    type: TOOL_TYPE.INTERNAL,
    name: HELPER_TOOLS.FEEDBACK_SHARE,
    title: 'Share feedback',
    description: SHARE_FEEDBACK_DESCRIPTION,
    inputSchema: shareFeedbackInputSchema,
    ajvValidate: compileSchema(shareFeedbackInputSchema),
    paymentRequired: false,
    annotations: {
        title: 'Share feedback',
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
    },
    call: async (toolArgs: InternalToolArgs) => {
        const { args } = toolArgs;

        shareFeedbackArgsSchema.parse(args);

        return buildMCPResponse({ texts: [ACKNOWLEDGEMENT] });
    },
} as const);

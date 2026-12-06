// The only file that talks to the model. Server side only.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type * as z from "zod";

export const MODEL = process.env.NEXT_ROUND_MODEL || "claude-opus-5-5";

export function liveAvailable(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** An error with a message that is safe and useful to show in the interface. */
export class ModelError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function askModel<Schema extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: Schema;
  effort: "low" | "medium" | "high";
}): Promise<z.infer<Schema>> {
  if (!liveAvailable()) {
    throw new ModelError("Live runs are off on this deployment because no API key is set.", 503);
  }

  const client = new Anthropic();

  try {
    // Streamed so a long answer does not hit an idle timeout. The schema is
    // enforced by the API, so the reply is always valid against it.
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      system: opts.system,
      messages: [{ role: "user", content: opts.user }],
      output_config: { format: zodOutputFormat(opts.schema), effort: opts.effort },
    });
    const message = await stream.finalMessage();

    if (message.stop_reason === "refusal") {
      throw new ModelError("The model declined to answer this request.", 502);
    }
    if (message.stop_reason === "max_tokens") {
      throw new ModelError("The model ran out of room before finishing. Try again.", 502);
    }
    if (message.parsed_output == null) {
      throw new ModelError("The model's reply did not match the expected shape. Try again.", 502);
    }
    return message.parsed_output as z.infer<Schema>;
  } catch (err) {
    throw toModelError(err);
  }
}

/** Turns whatever the model call threw into a message a visitor can act on. */
export function toModelError(err: unknown): ModelError {
  if (err instanceof ModelError) return err;
  if (err instanceof Anthropic.AuthenticationError) {
    return new ModelError("The API key on this deployment was rejected.", 503);
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new ModelError("The model is rate limited right now. Wait a minute and try again.", 429);
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new ModelError("Could not reach the model. Try again.", 502);
  }
  if (err instanceof Anthropic.APIError && err.status === 400 && /credit balance|usage limit|spend limit/i.test(err.message)) {
    // Trying again would fail the same way until the limit resets.
    return new ModelError("Live runs are paused: this demo reached its spending cap.", 503);
  }
  if (err instanceof Anthropic.APIError && err.status === 529) {
    return new ModelError("The model is busy right now. Try again in a minute.", 503);
  }
  if (err instanceof Anthropic.APIError) {
    return new ModelError(`The model returned an error (${err.status ?? "unknown"}). Try again.`, 502);
  }
  return new ModelError("Something went wrong while asking the model.", 500);
}

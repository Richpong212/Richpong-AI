/**
 * Provider-independent chat roles.
 * Each provider translates these into its native request format.
 */
export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: string;
}

/**
 * Generation settings shared across inference providers.
 * Unsupported settings must not be silently ignored.
 */
export interface GenerationOptions {
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly topP?: number;
  readonly stopSequences?: readonly string[];
}

export interface ChatRequest {
  readonly model: string;
  readonly messages: readonly ChatMessage[];
  readonly options?: GenerationOptions;
  readonly signal?: AbortSignal;
}

export interface TokenUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly totalTokens: number;
}

export type FinishReason = "stop" | "length" | "content_filter" | "unknown";

export interface ChatResponse {
  readonly model: string;
  readonly content: string;
  readonly finishReason: FinishReason;
  readonly usage?: TokenUsage;
}

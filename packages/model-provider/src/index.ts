// Public contracts for provider-independent inference.

export type {
  ChatRole,
  ChatMessage,
  GenerationOptions,
  ChatRequest,
  TokenUsage,
  FinishReason,
  ChatResponse,
} from "./contracts/chat.contract.js";

export type {
  TextDeltaEvent,
  CompletionEvent,
  ChatStreamEvent,
} from "./contracts/stream.contract.js";

export type {
  ModelCapabilities,
  ModelInformation,
} from "./contracts/model.contract.js";

export type { ModelProvider } from "./contracts/provider.contract.js";

export { ProviderError } from "./errors/provider.error.js";

export type {
  ProviderErrorCode,
  ProviderErrorOptions,
} from "./errors/provider.error.js";

export {
    OllamaProvider,
} from "./providers/ollama/ollama.provider.js";

export type {
    OllamaProviderOptions,
} from "./providers/ollama/ollama.types.js";

import { parseNdjsonStream } from "../../transport/ndjson.parser.js";
import { mapCompletionEvent } from "./ollama.mapper.js";
import { throwIfOllamaStreamError } from "./ollama.error.js";

import type {
  ModelProvider,
  ModelInformation,
  ChatRequest,
  ChatResponse,
  ChatStreamEvent,
} from "../../index.js";

import { ProviderError } from "../../errors/provider.error.js";

import { createRequestLifecycle } from "../../lifecycle/request.lifecycle.js";

import { mapChatRequest, mapChatResponse, mapModel } from "./ollama.mapper.js";

import {
  validateModelsResponse,
  validateChatResponse,
} from "./ollama.validation.js";

import { mapHttpError } from "./ollama.error.js";

import type { OllamaProviderOptions } from "./ollama.types.js";

export class OllamaProvider implements ModelProvider {
  readonly name: string;

  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(options: OllamaProviderOptions) {
        this.name = options.name ?? "ollama";

    let url: URL;

    try {
      url = new URL(options.baseUrl);
    } catch (cause) {
      throw new ProviderError({
        provider: this.name,
        code: "INVALID_REQUEST",
        message: "Invalid Ollama base URL.",
        cause,
      });
    }

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new ProviderError({
        provider: this.name,
        code: "INVALID_REQUEST",
        message: "Unsupported Ollama base URL.",
      });
    }

    this.baseUrl = url.href.replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? 120_000;
  }

  async listModels(signal?: AbortSignal): Promise<readonly ModelInformation[]> {
    const response = await this.requestJson(
      "/api/tags",
      { method: "GET" },
      signal,
    );

    return validateModelsResponse(response).models.map(mapModel);
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    if (!request.model.trim() || request.messages.length === 0) {
      throw new ProviderError({
        provider: this.name,
        code: "INVALID_REQUEST",
        message: "A model and chat messages are required.",
      });
    }

    const response = await this.requestJson(
      "/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(mapChatRequest(request, false)),
      },
      request.signal,
    );

    const chatResponse = validateChatResponse(response);

    if (!chatResponse.done) {
      throw new ProviderError({
        provider: this.name,
        code: "INVALID_RESPONSE",
        message: "Ollama returned an incomplete chat response.",
      });
    }

    return mapChatResponse(chatResponse);
  }

    async *streamChat(
        request: ChatRequest,
    ): AsyncIterable<ChatStreamEvent> {
        if (!request.model.trim() || request.messages.length === 0) {
            throw new ProviderError({
                provider: this.name,
                code: "INVALID_REQUEST",
                message: "A model and chat messages are required.",
            });
        }

        const lifecycle = createRequestLifecycle({
            provider: this.name,
            timeoutMs: this.timeoutMs,
            ...(request.signal !== undefined
                ? { signal: request.signal }
                : {}),
        });

        try {
            lifecycle.throwIfAborted();

            const response = await fetch(
                `${this.baseUrl}/api/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(
                        mapChatRequest(request, true),
                    ),
                    signal: lifecycle.signal,
                    redirect: "error",
                },
            );

            if (!response.ok) {
                await response.body?.cancel()
                    .catch(() => undefined);

                throw mapHttpError(response.status);
            }

            if (!response.body) {
                throw new ProviderError({
                    provider: this.name,
                    code: "INVALID_RESPONSE",
                    message: "Ollama returned an empty response stream.",
                });
            }

            for await (const payload of parseNdjsonStream(
                response.body,
                {
                    provider: this.name,
                    signal: lifecycle.signal,
                },
            )) {
                lifecycle.throwIfAborted();

                throwIfOllamaStreamError(payload);

                const chunk = validateChatResponse(payload);

                if (chunk.message.content.length > 0) {
                    yield {
                        type: "text_delta",
                        content: chunk.message.content,
                    };
                }

                if (chunk.done) {
                    lifecycle.throwIfAborted();

                    yield mapCompletionEvent(chunk);
                    return;
                }
            }

            throw new ProviderError({
                provider: this.name,
                code: "INVALID_RESPONSE",
                message: "Ollama stream ended without a completion event.",
            });
        } catch (cause) {
            lifecycle.throwIfAborted();

            if (cause instanceof ProviderError) {
                throw cause;
            }

            throw new ProviderError({
                provider: this.name,
                code: "PROVIDER_UNAVAILABLE",
                message: "Ollama streaming connection failed.",
                retryable: true,
                cause,
            });
        } finally {
            lifecycle.dispose();
        }
    }

  private async requestJson(
    path: string,
    requestOptions: RequestInit,
    callerSignal?: AbortSignal,
  ): Promise<unknown> {
    const lifecycle = createRequestLifecycle({
      provider: this.name,
      timeoutMs: this.timeoutMs,
      ...(callerSignal !== undefined ? { signal: callerSignal } : {}),
    });

    try {
      lifecycle.throwIfAborted();

      const response = await fetch(`${this.baseUrl}${path}`, {
        ...requestOptions,
        signal: lifecycle.signal,
        redirect: "error",
      });

      if (!response.ok) {
        // Release the unused response body.
        await response.body?.cancel();

        throw mapHttpError(response.status);
      }

      try {
        const payload: unknown = await response.json();

        lifecycle.throwIfAborted();

        return payload;
      } catch (cause) {
        lifecycle.throwIfAborted();

        throw new ProviderError({
          provider: this.name,
          code: "INVALID_RESPONSE",
          message: "Ollama returned an invalid JSON response.",
          cause,
        });
      }
    } catch (cause) {
      lifecycle.throwIfAborted();

      if (cause instanceof ProviderError) {
        throw cause;
      }

      throw new ProviderError({
        provider: this.name,
        code: "PROVIDER_UNAVAILABLE",
        message: "Unable to communicate with Ollama.",
        retryable: true,
        cause,
      });
    } finally {
      lifecycle.dispose();
    }
  }
}

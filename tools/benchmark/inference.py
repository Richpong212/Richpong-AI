"""Measure inference performance through Ollama's streaming HTTP API."""

import argparse
import json
import time
from urllib.request import Request, urlopen


def parse_arguments():
    parser = argparse.ArgumentParser(
        description="Richpong AI inference benchmark"
    )

    parser.add_argument(
        "--endpoint",
        default="http://127.0.0.1:11434",
        help="Inference server base URL",
    )

    parser.add_argument(
        "--model",
        default="qwen3:8b",
        help="Model to benchmark",
    )

    parser.add_argument(
        "--prompt",
        default="Explain what inference means in AI in three sentences.",
        help="Prompt sent to the model",
    )

    parser.add_argument(
        "--timeout",
        type=float,
        default=300,
        help="Network operation timeout in seconds",
    )

    parser.add_argument(
        "--runs",
        type=int,
        default=1,
        help="Number of consecutive benchmark requests",
    )

    parser.add_argument(
        "--keep-alive",
        default="5m",
        help="How long the model remains loaded after inference",
    )

    arguments = parser.parse_args()

    if arguments.runs < 1:
        parser.error("--runs must be at least 1")

    return arguments


def nanoseconds_to_seconds(duration):
    return duration / 1_000_000_000


def calculate_throughput(token_count, duration):
    duration_seconds = nanoseconds_to_seconds(duration)

    if duration_seconds <= 0:
        return 0.0

    return token_count / duration_seconds


def benchmark_inference(endpoint, model, prompt, timeout, keep_alive):
    payload = {
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": prompt,
            }
        ],
        "stream": True,
        "think": False,
        "keep_alive": keep_alive,
    }

    request = Request(
        url=f"{endpoint.rstrip('/')}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    first_token_time = None
    final_response = None

    # A monotonic clock prevents system clock changes from
    # affecting our latency measurements.
    request_start_time = time.perf_counter()

    with urlopen(request, timeout=timeout) as response:
        for line in response:
            if not line.strip():
                continue

            chunk = json.loads(line)

            if "error" in chunk:
                raise RuntimeError(chunk["error"])

            content = chunk.get("message", {}).get("content", "")

            if content:
                # Measure when the client receives its first
                # visible content, not when HTTP headers arrive.
                if first_token_time is None:
                    first_token_time = time.perf_counter()

                print(content, end="", flush=True)

            if chunk.get("done"):
                final_response = chunk
                break

    request_end_time = time.perf_counter()

    if final_response is None:
        raise RuntimeError(
            "Inference stream ended without a completion event."
        )

    if first_token_time is None:
        raise RuntimeError(
            "Inference completed without generating visible content."
        )

    return {
        "model": model,
        "time_to_first_token": (
            first_token_time - request_start_time
        ),
        "end_to_end_latency": (
            request_end_time - request_start_time
        ),
        "server_duration": nanoseconds_to_seconds(
            final_response["total_duration"]
        ),
        "model_load_duration": nanoseconds_to_seconds(
            final_response["load_duration"]
        ),
        "prompt_processing_duration": nanoseconds_to_seconds(
            final_response["prompt_eval_duration"]
        ),
        "generation_duration": nanoseconds_to_seconds(
            final_response["eval_duration"]
        ),
        "input_tokens": final_response["prompt_eval_count"],
        "output_tokens": final_response["eval_count"],
        "prompt_throughput": calculate_throughput(
            final_response["prompt_eval_count"],
            final_response["prompt_eval_duration"],
        ),
        "generation_throughput": calculate_throughput(
            final_response["eval_count"],
            final_response["eval_duration"],
        ),
    }


def print_report(metrics):
    print("\n\n" + "=" * 60)
    print("RICHPONG AI — INFERENCE BENCHMARK")
    print("=" * 60)

    print(f"Model:                  {metrics['model']}")
    print(f"Input tokens:           {metrics['input_tokens']}")
    print(f"Output tokens:          {metrics['output_tokens']}")
    print("-" * 60)

    print(f"Time to first token:    {metrics['time_to_first_token']:.2f} s")
    print(f"End-to-end latency:     {metrics['end_to_end_latency']:.2f} s")
    print(f"Server duration:        {metrics['server_duration']:.2f} s")
    print(f"Model loading:          {metrics['model_load_duration']:.2f} s")
    print(f"Prompt processing:      {metrics['prompt_processing_duration']:.2f} s")
    print(f"Token generation:       {metrics['generation_duration']:.2f} s")
    print("-" * 60)

    print(f"Prompt throughput:      {metrics['prompt_throughput']:.2f} tokens/s")
    print(f"Generation throughput:  {metrics['generation_throughput']:.2f} tokens/s")
    print("=" * 60)


def main():
    arguments = parse_arguments()

    print(f"Benchmarking model: {arguments.model}")
    print(f"Inference endpoint: {arguments.endpoint}")
    print("\nModel response:\n")

    results = []

    for run_number in range(1, arguments.runs + 1):
        print(f"\nRun {run_number}/{arguments.runs}\n")

        metrics = benchmark_inference(
            endpoint=arguments.endpoint,
            model=arguments.model,
            prompt=arguments.prompt,
            timeout=arguments.timeout,
            keep_alive=arguments.keep_alive,
        )

        results.append(metrics)
        print_report(metrics)

    if len(results) > 1:
        print("\nBENCHMARK COMPARISON")
        print("-" * 60)

        for run_number, metrics in enumerate(results, start=1):
            print(
                f"Run {run_number}: "
                f"TTFT={metrics['time_to_first_token']:.2f}s | "
                f"Total={metrics['end_to_end_latency']:.2f}s | "
                f"Load={metrics['model_load_duration']:.2f}s | "
                f"Speed={metrics['generation_throughput']:.2f} t/s"
            )


if __name__ == "__main__":
    main()

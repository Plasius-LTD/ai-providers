# Loopback Ollama chat contract

createLoopbackOllamaChat(policy, ports?) captures port1..65535, canonical lowercase
model:tag (optional namespace, <=128characters), timeoutMs1..60000,
maxConcurrent1..4, contextTokens512..32768, maxOutputTokens1..2048,
temperature0..1 and keepAliveSeconds0..300. Exactly these own data fields are
accepted through strict Schema snapshots; no source/options reference is retained.
The optional trusted fetch port is captured once. Default native fetch is used
only when chat is called. Native streams/signals/Response belong to the same realm.

chat(messages, signal?) accepts1..32 closed system/user/assistant messages, each
with nonempty content<=8192UTF8bytes. Bound the array before Schema traversal;
string length is bounded before encoding. The complete generated request must
fit65536UTF8bytes, including escaped controls/metadata. Model, route and generation
policy cannot be supplied by a job. The only endpoint is literal
http://127.0.0.1:<port>/api/chat, with no redirect, cookies, auth key, tool/image,
model-pull, download, process command, retry, logging or cache.

POST JSON uses streamfalse/thinkfalse, finite num_ctx/num_predict/temperature
and bounded keep_alive. Constructor policy is trusted host configuration, not
proof a model is installed, local, safe or approved. See ADR0005 and current
[Ollama chat](https://docs.ollama.com/api/chat),
[parameters](https://docs.ollama.com/modelfile) and
[cloud routing](https://docs.ollama.com/cloud) documentation, verified26December2026.
The running provider settings/models are never mutated by this module.

One overall relative deadline and caller abort fence fetch, response/body parsing
and final projection. API/body-reader consumes <=262144bytes and1024data chunks,
including empty chunks, with the remaining deadline. Bounded copies/native JSON
parsing are synchronous, not preemptible; final checks prevent late delivery.
Native cancellation cannot prove physical backend computation has stopped.
Hosts must separately enforce actual lease/executor capacity and local placement.

Success requires HTTP2xx, no redirect and application/json (parameters allowed).
Require exact configured model, done true, assistant/nonempty UTF8content<=16384,
no tool calls, and done_reason stop if supplied. Project only text and optional
inputTokens/outputTokens; counts are nonnegative safe integers<=1000000 and output
also<=maxOutputTokens. Thinking/extra diagnostics are discarded. Results are frozen.
The text is untrusted and cannot be played/delivered or apply effects until the
host's checker/authority boundaries pass. No arbitrary text-to-speech API is added.

Invalid configuration/messages/signal yield OllamaChatInputError with fixed
Invalid loopback chat input. Unavailable/status/body/provider/abort failures yield
OllamaChatUnavailableError with fixed Loopback chat unavailable. Busy admission
uses OllamaChatBusyError / Loopback chat busy. No error reflects raw fields,
provider response, nested exception or abort reason. A permanently noncooperative
fetch consumes its instance permit; restarting/quarantine is a host decision,
not an automatic retry. Completed ports release permits; late bodies are cancelled.

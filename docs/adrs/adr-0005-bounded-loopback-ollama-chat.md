# ADR0005: Optional bounded loopback Ollama chat transport

Status: accepted for source implementation; publication remains blocked by Task46.

Task55 is a native child of package Story2661, related to speech Story2644 under
Feature2637/Epic2636. Its consuming host inherits the registered disabled remote
hearthward.family-playtest.enabled flag. The library has no entitlement authority.

Current provider contracts/readiness/fakes do not perform Ollama I/O. Implement
actual optional ollama-chat over qualified API1.8.0/body-reader and Schema1.5.9.
These are optional peers, with exact dev pins for qualification: ordinary root
consumers must not install/load either transport peer. Keep root APIs/dependencies
stable, isolate the leaf with splittingfalse, and ship ESM/CJS plus both declarations.
No private generic request/stream/schema implementation or new service is needed.

The constructor fixes a literal loopback port, exact canonical model:tag and
explicit resource policy. Calls contain bounded closed text messages and optional
abort, with no URL/model/tool/executable/credential override. Only POST /api/chat,
streamfalse/thinkfalse and finite generation/context/keepalive controls are sent.
Native redirects are errors; request credentials are omitted. One deadline covers
headers and response consumption, with a bounded concurrency counter and no retry.
A timed-out fetch port retains its permit until settlement, preventing hidden
noncooperative request accumulation. Observe cancellation failures/late responses.

Project only finished exact-model assistant text and bounded optional token counts.
Reject tool actions, truncated completion, malformed or oversized output with fixed
errors. Text remains untrusted: the host's mandatory checker and world authority
are separate. No logging, telemetry, cache, storage, worker polling or TTS bypass.

Loopback routing does not prove local inference. Ollama can route its local API
through cloud models; deployment must qualify approved preinstalled local models
and backend cloud controls. No live provider, model/OS/network configuration or
inference is changed by this source/test slice. Zero-incremental-cost acceptance
and actual worker/STT/TTS/moderation remain open.

CONTRIBUTING.md requires publish approvals via production protection rules. Task46
still needs the owner-named approver; source implementation/CI cannot waive this.
No CD dispatch, staging, token, local publication or private candidate adoption
before the approved release/registry/provenance/consumer gates. Disable the
consuming remote feature before rollback; no alternate host or paid fallback.

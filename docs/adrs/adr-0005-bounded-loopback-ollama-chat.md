# ADR0005: Optional bounded loopback Ollama chat transport

Status: accepted; published and independently qualified in 0.2.0. Host adoption remains separate.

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

CONTRIBUTING.md requires publish approvals via production protection rules. The
owner selected zephod111r; production now requires that reviewer, admits only
main, and disables administrator bypass. Self-review is allowed for the sole
owner to approve an owner-initiated run. The owner manually approved each actual
production stage; the agent did not approve in their name. This does not close
Task23's separate scope. See the release evidence and qualification outcome.


## Published qualification (26 December 2026)

Normal main/cd.yml/production OIDC published 0.2.0 at
ecc8834b979871c1a1161cae501942db3ee7d5e3 after exact-main CI51918962915.
CD51919385661 succeeded after the owner's manual production approval. Current
owner-authenticated npm binding matched Plasius-LTD/ai-providers / cd.yml /
production before dispatch. Pipeline-owned preparation PR57 and both protected
prepare/queue stages also passed with the owner's actual approvals.

The sealed30-file archive and SBOM were independently digest/source-checked.
Anonymous registry bytes equal the archive; tag/source, SHA512 integrity,
signed SLSA source/workflow provenance and npm signatures pass (24 signatures,
10 attestations). Fresh archive and registry installs each pass six native
ESM/CJS HTTP/abort/input cases, strict NodeNext .mts/.cts with skipLibCheck:false
and audit0. Separate fresh legacy-root installations load both formats with
neither optional transport peer installed. No live model was invoked.

[Sanitized evidence](../release-evidence/ollama-chat-0.2.0.json) records exact
artifact IDs/digests, source/main CI/CD and approval assertions. These transport
checks do not establish local model placement, moderation, an installed worker,
physical phone audio or zero incremental cost. Host rollout stays disabled.

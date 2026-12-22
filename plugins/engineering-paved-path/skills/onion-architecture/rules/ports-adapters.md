# Ports and adapters: external systems

A **port** is an interface owned by the inner ring, named for the conversation it represents.
An **adapter** is the outer-ring class that implements it with a specific technology. Cockburn's
advice is to design ports "by purpose rather than by technology": `MailSender.send(...)`, not `callSmtp(...)`.

## Find the existing ports first

Look for the port interfaces (`contracts/ports.ts` in the reference layout), their adapters and their test
fakes before you add one. A typical set:

| Port | Adapter | Fake (`adapters/mocks.ts`) |
|---|---|---|
| `PaymentGateway` | `adapters/payments/stripe.ts` | `FakePaymentGateway` |
| `MailSender` | `adapters/mail/smtp.ts` | `FakeMailSender` |
| `LLMProvider` | `adapters/llm/anthropic.ts` | `FakeLLMProvider` |
| `SecretsProvider` | `adapters/secrets/env.ts` | `FakeSecretsProvider` |

## Adding an integration

1. **Port.** Add the interface to the contracts. Inputs and outputs are domain
   types, never SDK types (no `Stripe.PaymentIntent`, no `OpenAI.ChatCompletion`).
   The SDK can then change without touching the core.
2. **Adapter.** Put the implementation in `adapters/<name>/<tech>.ts`. Parse the SDK's response into the domain type
   here (with Zod if the shape is untrusted). Map SDK failures to `ExternalServiceError` or `ConfigError`.
3. **Wire it.** Add a lazy getter in the container, plus an override so tests can inject a
   fake. Secrets come from the secrets port or the config, never from `process.env` in a module.
4. **Fake.** Add a deterministic fake next to the others.
5. **Consume.** Services call `this.container.<port>` and never import the adapter class.

## When not to add a port

Ports are for things with real I/O or a real second implementation (including the test fake). A pure helper
that happens to live in `adapters/`, such as a text parser, is not an
adapter but domain logic in the wrong folder. Move it inward (ring 1) rather than wrapping it in an interface.

## Must not

- An adapter importing from `modules/**` (enforced: `adapters-point-inward`). Move the shared constant
  into the adapter or ring 1.
- A service doing `new SomeAdapter(...)`. Only the container constructs adapters.
- Leaking SDK errors or types through the port.

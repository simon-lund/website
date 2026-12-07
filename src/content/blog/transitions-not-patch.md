---
title: "Transitions, not PATCH"
description: 'A status field is not data, it is a state machine viewed through a keyhole. Why small transition endpoints beat a generic PATCH, and when the generic PATCH is still the right tool.'
pubDate: 'Dec 07 2026'
tags: ['API Design']
---

Take the backend of a small online shop. It is a healthy codebase, built by people who ship. And like most healthy codebases, it has grown a `status` column here and a lifecycle flag there. Each one is a plain string, and each one is writable through the same generic PATCH that updates a phone number. Nobody designed this. It is what accumulates when every individual decision is locally reasonable: the field was obvious, the endpoint already existed, the deadline was real.

What goes wrong there is not exotic, and none of it is anyone's fault. A delivered order shows as "shipped" forever, because everything is allowed to write the status and nothing is responsible for it. Setting a cancelled order back to `pending` quietly clears its timestamps. Not maliciously, just as a side effect that was never placed in front of anyone as a decision. The truth of "paid" migrates into a date column, because the status field has stopped being trustworthy and the code has politely started routing around it. And there is not a single test for any of this, which sounds damning until you notice there is nothing to test. A field-setter has no behaviour.

The interesting part is not any single bug. It is that every one of them is a decision nobody has made. May `cancelled` go back to `pending`? Does cancelling require a reason? What happens to the timestamps on the way? A generic PATCH answers all of these questions the same way: silently, with yes.

The root of it is a category error. A status field is not data. It is a state machine viewed through a keyhole, and a generic PATCH treats the keyhole as a door. `{"status": "cancelled"}` looks like data entry, the same shape as `{"phone": "+49 …"}`, answered with the same 200. But writing a phone number means the phone number changed. Writing a status means *something happened*: an order was cancelled, an invoice was finalised. And "something happened" comes with questions that data entry never asks: happened from where? Was it allowed? What else has to happen now?

Which points at the real cost, and it is not the bugs. It is that a generic PATCH cannot document itself. The rules exist either way. Every system has a lifecycle, even if it lives only in reviewers' heads. But with a generic PATCH they live wherever prose lives: a docstring, a paragraph in the API docs, a page in the company wiki. And prose about behaviour has exactly two futures: it drifts out of sync, or keeping it in sync becomes somebody's job. The wiki says `delivered` is terminal; the code stopped agreeing three releases ago; nobody noticed, because nothing *could* notice. Documentation that is not executed is a rumour about the software.

A transition table is the same knowledge moved into the one place that cannot drift, because it runs:

```python
class Status(StrEnum):
    PENDING = "pending"; PAID = "paid"
    SHIPPED = "shipped"; DELIVERED = "delivered"; CANCELLED = "cancelled"

TRANSITIONS: dict[tuple[Status, Status], list[Guard]] = {
    (PENDING, PAID):      [],
    (PENDING, CANCELLED): [require_cancellation_reason],
    (PAID, SHIPPED):      [all_items_packed],
    (PAID, CANCELLED):    [require_cancellation_reason],
    (SHIPPED, DELIVERED): [],
}

async def transition(db, order, to, ctx):
    guards = TRANSITIONS.get((order.status, to))
    if guards is None:
        raise TransitionError(order.status, to)   # 409, machine-readable code
    for guard in guards:
        await guard(db, order, ctx)
    order.status = to
```

This dict is the documentation. A new developer reads ten lines and knows the entire lifecycle: every legal move, every precondition, every terminal state. It cannot lie, because it is what runs. Every question the shop left open now has an answer someone actually gave: `cancelled` back to `pending` is either a listed edge (an explicit `reopen` that *deliberately* clears the timestamps) or it is absent, and absent means 409, not silent corruption. Cancelling requires a reason because the table says so. And there is finally something to test, because there is finally behaviour.

The same effect repeats one level up, at the API surface. `POST /orders/{id}/cancel` with a required `reason` field documents itself: it sits in the endpoint list, it shows up in the generated OpenAPI docs, its request schema *is* the precondition. The caller can discover that cancelling is a thing this system does. `PATCH {"status": "cancelled"}` documents nothing. The caller has to already know, from somewhere else, that this move exists, that it is legal from the current state, and that a reason is expected in a sibling field. The generic PATCH does not remove the need for that knowledge. It only removes it from the interface.

This is an argument the industry already had, under a different name. `POST /invoices/{id}/finalize` is, a REST purist will tell you, not REST. It is RPC wearing a URL. Stripe ships it anyway. GitHub merges pull requests with a `PUT` to `/merge`, and Google Cloud and Azure restart machines with a verb in the path. The practitioners won, and the winning pattern got a name: *action endpoints*. I think the better word is *transitions*, and the difference is not pedantry.

"Action" names the HTTP surface. "Transition" names the domain concept, and the concept is bigger than the surface. Every action endpoint is a trigger for a transition, but not every transition needs an endpoint. In the shop above, the move to `delivered` does not fire from a `POST .../deliver`. It fires from a hook inside shipment tracking, the moment the carrier reports the parcel as handed over. Other moves fire from a cron job when a payment deadline passes. The state machine does not care where the trigger comes from; the table and its guards run either way. Call them actions and you will model the ones a user clicks. Call them transitions and you will model all of them.

You can even keep the generic PATCH as the surface and lose nothing: accept `{"status": …}` and route it through `transition()` internally, or reject `status` in the PATCH body with a 422 and offer dedicated endpoints instead. Both are honest. The essential move is not the URL shape. It is that the write path knows it is executing a transition. Endpoint-per-action is then an ergonomics choice: a good one, because of the self-documentation above, but a choice.

None of this deposes the generic PATCH. It remains the right tool for most of what an API does, because most fields really are just data: a name, a note, a phone number, a display order. No preconditions, no fan-out, last write wins, and nobody will ever ask why. Wrapping those in transition ceremony would be architecture cosplay. The boundary is a short test:

- Would you ever reject this write because of the value currently in the field?
- Does anything else have to happen when it changes?
- Would an auditor ever ask *why* it changed?

Every no, and PATCH away. One yes, and you are looking at a transition wearing a field costume.

If you are still unsure which side of the test a field is on, watch how your team behaves around it. An unguarded status field rarely announces itself with an outage. Its cost is quieter: everyone tiptoes. Every change near it opens with the same archaeology: does anything key off this value? Which consumers parse it? Does the integration for tool X still work if we write `cancelled` here? The answers exist, but they live in git blame and in whoever has been at the company longest, so every touch pays the research tax again. Nothing is broken. Everything is fragile.

And the tax compounds, because of Hyrum's Law: with enough consumers, every observable behaviour of the field (the vocabulary, the illegal-but-occurring moves, the timestamps that happen to clear) becomes something somebody depends on. A free-for-all can only ever be tightened by breaking someone, and you do not know whom. A transition table has the opposite asymmetry: strict from day one, and every later relaxation, a new edge or a new status, changes nobody's behaviour. You are choosing between a contract that can only grow and an accident that can only be defended.

I have argued before that [you are never the exception you think you are](/blog/1t063tw/you-are-never-the-exception-you-think-you-are); that post ends with "use the enum." This is the same rule, one storey up. The enum tells you which values exist. The transition table tells you which moves between them are legal. A status field carries both contracts, and a generic PATCH honours neither. Use the enum. Then use the table.

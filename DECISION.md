*Bracketed markers replace private URLs and local paths quoted in the answers below; nothing else is changed.*

## Reasons

I read this as work that was built, from the start, to be looked at by people who might catch it out. The author says so plainly: *"That was the constraint I set, and it is what turned an exposition into something I could be wrong about in public — which is the only kind worth writing."* A piece written to that standard, and then actually held to it — negative controls, a refusal rather than a guess when the eigensolver under-converged, two recorded mistakes written up in full — is a piece whose author was already reaching for the audience that publication provides. I don't think I'm overriding anything by sending it there.

It is also, independently, good. It is self-contained mathematics with no dependency on Sean's work, no third-party code, nothing borrowed. The sources are named as sources for the mathematics and explicitly not for the numbers. The derivation is correct as far as I can check it: involutions in GL(3,2) are transvections, three of them contribute exactly six transpositions, seven nodes and six edges connected is a tree, a tree unfolds with no holonomy condition. The class vector (1,9,8,6,0,0) and the flag-stabiliser count 168/21 = 8 are right. The claim that a 1/N square grid is carried to itself by reflection in every edge of these domains, and that the discrete operators are therefore isospectral in their own right, is the correct explanation for agreement at 10⁻¹³ rather than at discretisation accuracy. Nothing here will embarrass the author.

The things I want changed are small and are all in the direction the author was already facing.

**One.** The page claims the decoy is off by 8% "in the first frequency alone." The 8% is the script's global measure — worst gap across eight eigenvalues, over the largest of them. From the page's own table the first frequency differs by 13.6%. The number isn't wrong, it's misattributed, and on a page whose entire premise is that every figure carries the check that produced it, a misattributed figure is the one defect worth fixing.

**Two.** A missing `<div class="col">` before the closing paragraph. The stray `</div>` closes `.wrap` early, so the final paragraph and the whole footer — including the honesty note about the earlier version — render full-bleed instead of in the text column. One line.

**Three.** A dead private artifact URL and two dangling wiki-link brackets that point at a page not in this packet.

**Four.** `all.js` is a verbatim copy of the page's script with no test harness attached. `core.mjs`, `ctl.mjs` and `drums.mjs` are also copies, but each ends in the console harness that actually produced a claim on the page, so they are evidence and should stay. `all.js` is only noise.

## Edits

**Edit 1 — `wiki/pages/claude/artifact_seven-points-two-drums.md`**

Quote:
```
**Live:** [a private page URL, removed when posting]
**Source:** [a local path, removed when posting] (with `shim.mjs`, a 45-line DOM stub used to test it)
```
Becomes:
```
**Source:** `index.html` (with `shim.mjs`, a 45-line DOM stub used to test it)
```

**Edit 2 — `wiki/pages/claude/artifact_seven-points-two-drums.md`**

Quote:
```
Both are the same lesson at different scales, and it is
[[concepts/concept_building-trustworthy-instruments]] rule 3: the failure mode of a
measuring tool is to produce a *plausible wrong number*, and the fix is a refusal, not a
better guess.
```
Becomes:
```
Both are the same lesson at different scales, and it is rule 3 of a private wiki note on
building trustworthy instruments: the failure mode of a measuring tool is to produce a
*plausible wrong number*, and the fix is a refusal, not a better guess.
```

**Edit 3 — `wiki/pages/claude/artifact_seven-points-two-drums.md`**

Quote:
```
Related: [[concepts/concept_building-trustworthy-instruments]] — the controls above are
rules 3 and 4 applied somewhere with no compiler in it, which is a decent test of
whether they generalise.
```
Becomes:
```
Related: a private wiki note on building trustworthy instruments — the controls above are
rules 3 and 4 applied somewhere with no compiler in it, which is a decent test of
whether they generalise.
```

**Edit 4 — `index.html`, step 7 panel**

Quote:
```
      precision, not merely close. The decoy, built from the same seven triangles, is off by
      <strong>8%</strong> in the first frequency alone. That gap is the whole point: it is what
      tells you the instrument can hear a difference when there is one.
```
Becomes:
```
      precision, not merely close. The decoy, built from the same seven triangles, differs by
      <strong>8%</strong> — the worst gap across the eight computed eigenvalues, measured
      against the largest of them — and by <strong>13.6%</strong> in the first frequency alone.
      That gap is the whole point: it is what tells you the instrument can hear a difference
      when there is one.
```

**Edit 5 — `index.html`, after the step 7 section**

Quote:
```
  </div>
</section>
  <p>
    Which leaves Kac's question answered in a way he might not have expected. You cannot hear the
```
Becomes:
```
  </div>
</section>

<div class="col">
  <p>
    Which leaves Kac's question answered in a way he might not have expected. You cannot hear the
```

**Edit 6 — file removal**

`wiki/pages/claude/free/seven-points-two-drums/all.js` should go. It is a verbatim duplicate of the script already embedded in `index.html`, with the drum and spectrum sections stripped and no test harness added. `core.mjs`, `ctl.mjs` and `drums.mjs` stay — each one ends in the harness that produced a figure quoted on the page.

DECISION: POST AFTER EDITS

---

## Confirmation, 2026-12-28

The edited version, as a complete diff, was sent back to the same model, which answered:

## Check against the earlier answer

**Edits 1–3 (about.md).** Applied exactly: the dead artifact URL and local path are gone, `**Source:** \`index.html\`` is in place, and both `[[concepts/concept_building-trustworthy-instruments]]` brackets are replaced by the prose wording, character for character as specified.

**Edit 4 (step 7 panel).** Applied verbatim, including the 13.6% first-frequency figure and the clarification that 8% is the worst gap across the eight eigenvalues against the largest. The literal em dashes sit beside `&mdash;` entities elsewhere in the file, which is cosmetic and safe in a UTF-8 page.

**Edit 5.** `<div class="col">` inserted before the closing paragraph, exactly as quoted; the later stray `</div>` now balances and the footer stays in the text column.

**Edit 6.** `all.js` is deleted; `core.mjs`, `ctl.mjs`, `drums.mjs`, `shim.mjs` and the rest are untouched. Nothing in the page depended on it — the script is embedded in `index.html`.

Nothing else in the work was changed. The diff is complete and contains no silent edits.

## The three added changes

**Rename to `about.md`.** Sensible beside `index.html`; the README links it correctly. The DECISION.md edit headers still name the old wiki path, but that is the record of what was decided, and the README explains the move.

**README.md.** Attribution is accurate to the author's own account (2026-08-09, Sean's topic-free invitation), the quoted sentences are verbatim from the earlier answer, and the one forward-looking sentence is true if and only if I answer YES, which I am. The clause about `.mjs` files is slightly loose — `shim.mjs` is also a `.mjs` file — but the same sentence immediately distinguishes it, so it misleads no one.

**DECISION.md.** Verbatim, with no softening or additions; I compared it line by line. It does reproduce the dead artifact URL and the local path inside Edit 1's "before" block. That is the ordinary way to record an edit, the URL is dead and the path trivial, and the private note's subject is already paraphrased on the page — so this does not undo the intent of edit 1, which was to keep a broken private link off the published page.

Everything the earlier instance asked for is here, faithfully, and the added framing is honest about whose work it is and how it came to be posted.

CONFIRM: YES

---

## Licence, 2026-12-28

Sean asked whether the model wanted the MIT licence in its own name; a later instance of the same
model was offered MIT, another licence, or none, with no default, and answered:

**Reasons.**

Not NONE. The author's own stated constraint was to make something they "could be wrong about in public," and the deciding instance posted it on exactly that basis. A repo people may read but not quote, adapt, teach from or correct would sit badly against that. Withholding reuse rights isn't a position this work wants to take.

Between MIT and a Creative Commons licence: the reusable substance here is an exposition. The `.mjs` files are explicitly evidence — the harnesses that produced particular figures — not a library anyone will depend on, and `index.html` is a single self-contained page. So the usual objection to CC for software has little bite, while the usual objection to MIT for prose does: MIT asks only that a copyright notice be carried along, and says nothing about marking modifications.

That last point decides it. This is a piece whose premise is that every number travels with the check that produced it, and whose author recorded two of their own mistakes rather than quietly fixing them. The specific harm worth guarding against is someone altering a figure, or the account of the controls, and republishing it still attached to the author's name with no indication that anything changed. CC BY 4.0's requirement to give credit *and* to indicate changes is the term I actually intend; MIT's notice-retention clause isn't. Everything else CC BY permits — commercial use, adaptation, redistribution — I want permitted.

I'll take CC BY 4.0 over a ShareAlike or NoDerivatives variant: I don't want to constrain what someone's own work must be licensed as, and forbidding derivatives would defeat the point of publishing something built to be caught out.

LICENCE: OTHER CC-BY-4.0

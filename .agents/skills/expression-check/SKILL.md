---
name: expression-check
description: Use before finalizing any user-facing copy, UI text, prompts, or localized content to audit causal logic, realism, tone, and cross-language naturalness
---

# Expression & Logic Check

## Overview

A mandatory quality gate before delivering any AI-generated copy (UI labels, daily prompts, marketing/product text, or multi-language rewrites). Reject and rewrite anything that sounds logical-flawed, melodramatic, or translation-heavy.

## 5-Gate Audit Checklist

Run every candidate line through all 5 gates. If any gate fails, **REJECT and rewrite** that line before presenting it to the user:

1. **Causal & Logical Sanity**
   - Does the sentence invert cause and effect, over-attribute, or make an unearned logical leap?
   - Reject statements that force false conclusions out of unrelated moments or symptoms.
2. **Lived-In Realism vs. Melodrama / AI Cliché**
   - Cut hollow emotional padding, melodrama, and generic AI phrasing.
   - Ask: *Would a real person actually say or write this in context, or does it sound like generated filler?*
3. **UI & Context Fit**
   - Does the phrasing match the actual product surface, space constraints, and user action?
   - Avoid repetitive template structures across adjacent items when varied, direct phrasing works better.
4. **Native Fluency per Locale**
   - Audit every target locale independently — never rubber-stamp literal translations or mechanical script conversion.
   - Ensure each language reads like natural, idiomatic usage with locale-appropriate punctuation.
5. **Project Rules & Restraint**
   - Enforce any hard constraints defined in the project's `AGENTS.md` or style guide (banned words, formatting, tone).
   - Remove filler words; if a shorter phrase says the same thing with more punch, cut the extra words.

## Execution Rule

- **Subagent Execution**: Launch an independent `subagent` (`self`) to run this 5-gate audit instead of self-reviewing in the main conversation. Pass the draft copy, target locales, and UI context to the subagent.
- When auditing a draft, state the exact flaw for any rejected line and fix only what failed — do not scrap valid parts of other lines unnecessarily.
- Only present copy to the user after every line passes all 5 gates.

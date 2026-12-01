---
name: expression-check
description: Use before finalizing any user-facing copy, UI text, prompts, or localized content to audit causal logic, realism, tone, and cross-language naturalness
---

# Expression & Logic Check

## Overview

A mandatory quality gate before delivering any AI-generated copy (UI labels, daily prompts, marketing/product text, or multi-language rewrites). Reject and rewrite anything that sounds logical-flawed, melodramatic, or translation-heavy.

## 5-Gate Audit Checklist

Run every candidate line through all 5 gates. If any gate fails, **REJECT and rewrite** that line before presenting it to the user:

1. **Causal & Logical Sanity (因果与常识)**
   - Does the sentence invert cause and effect or make an unearned logical leap?
   - Example failure: blaming a breakup or a realization on *one sentence* ("那句话让你明白光靠爱走不到最后") when the sentence is merely a moment or symptom, not the cause.
2. **Lived-In Realism vs. Melodrama / AI Cliché (去小说腔与鸡汤)**
   - Cut hollow emotional padding ("明明还相爱", "突然明白", "让人心碎", "体面退场", "灵魂共鸣") and AI-template phrasing.
   - Ask: *Would a real person actually say or think this out loud, or does it sound like a novel/self-help post?*
3. **UI & Context Fit (语境与交互匹配)**
   - Does the phrasing match the actual product surface and user action?
   - Avoid repetitive template structures (such as turning every prompt into a `……哪一句话……？` survey question when a crisp scene anchor works better).
4. **Native Fluency per Locale (各语种母语感)**
   - Audit `zh`, `zh-TW`, `en`, and `ja` independently — never rubber-stamp literal translations.
   - `zh-TW` must use natural Taiwanese phrasing and punctuation (`「」`), not mechanical Traditional conversion; `en` and `ja` must read like native internet/spoken usage.
5. **Hard Compliance & Restraint (硬性红线)**
   - Respect project rules (e.g., Zero Emoji, no medical/health/therapy/clinical/diagnosis words, no redundant subtitles).
   - Remove filler words; if a shorter phrase says the same thing with more punch, cut the extra words.

## Execution Rule

- When auditing your own draft or a subagent's draft, state the exact flaw for any rejected line and fix only what failed — do not scrap valid parts of other lines unnecessarily.
- Only present copy to the user after every line passes all 5 gates.

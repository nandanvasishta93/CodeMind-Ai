const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const DEMO_OBITUARIES = [
    (bugType) => `## 🪦 In Memoriam: \`${bugType || 'Unknown Bug'}\`

*"I lived fast, broke silently, and left a very confused developer."*

---

Born in the heat of a late-night coding session, this bug lived a brief but impactful life. 
It was introduced with the confidence of someone who had "definitely done this before" 
and survived undetected through three git commits and one "looks good to me" code review.

It is survived by its close relatives:
- 🦠 Off-by-One Error (cousin)
- 💀 Null Pointer Exception (distant relative)
- 🌀 Race Condition (estranged sibling)

**Cause of death:** A determined developer, a well-placed console.log, and eventually — inevitably — the Analyze button.

*May it rest in a place where loops always terminate.*

> 🕯️ *"I should have tested that."* — Developer, probably`,
    
    (bugType) => `## 🪦 Eulogy for \`${bugType || 'Mystery Bug'}\`

*"Here lies the bug that was 'definitely just a caching issue'."*

---

This bug will be remembered for its ability to hide in plain sight, 
appearing only in production, only on Fridays, and only when the senior developer was on holiday.

It fooled two developers, one rubber duck, and a tech lead who said 
*"that code looks fine to me"* while staring directly at it.

**Notable achievements:**
- Survived 4 hotfixes aimed at a different problem
- Appeared in 3 Stack Overflow questions (all with wrong answers marked correct)
- Made a developer question their career choice

*It has now been fixed. We will not speak of it again.*

> 🕯️ *"It's probably just a configuration issue."* — Senior Dev, last words`,
];

router.post('/', async (req, res) => {
    try {
        const { bugType, bugMessage, language } = req.body;
        
        if (isDemo(req)) {
            const fn = DEMO_OBITUARIES[Math.floor(Math.random() * DEMO_OBITUARIES.length)];
            return res.json({ obituary: fn(bugType) });
        }

        const text = await callAI(
            `You are a humorous technical writer who writes funny, dramatic "bug obituaries" — 
             death notices for bugs that have been fixed. Write in a mock-solemn tone. 
             Include: a dramatic epitaph, how the bug lived, how it was caught, fictional survivors (related bug types), 
             and a sardonic developer quote. Use markdown. Keep it under 200 words. Make it shareable and funny.`,
            `Bug type: ${bugType}\nBug message: ${bugMessage}\nLanguage: ${language}`,
            false,
            req
        );
        
        res.json({ obituary: text });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;


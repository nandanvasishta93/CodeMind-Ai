const express = require('express');
const router = express.Router();
const { callAI, isDemo } = require('../services/openai');

const FAMOUS_BUGS = [
    {
        pattern: 'LOOP_CONDITION_FAILURE',
        name: 'NASA Mars Climate Orbiter (1999)',
        description: 'A mismatch in loop/conversion logic caused a $327M spacecraft to be lost. The bug passed 10 months of testing.',
        lesson: 'Boundary conditions in iteration are catastrophically easy to get wrong. Always unit test edge values.',
        severity: 'catastrophic',
        url: 'https://en.wikipedia.org/wiki/Mars_Climate_Orbiter',
    },
    {
        pattern: 'NULL_REFERENCE',
        name: 'The Billion-Dollar Mistake (Tony Hoare, 1965)',
        description: 'The inventor of null references later called it "my billion-dollar mistake" for the crashes and security holes it has caused across all programming.',
        lesson: 'Null checks are not optional. Use Optional types, null-safe operators, or defensive guards.',
        severity: 'legendary',
        url: 'https://en.wikipedia.org/wiki/Null_pointer#History',
    },
    {
        pattern: 'OFF_BY_ONE_ERROR',
        name: 'Therac-25 Radiation Machine (1985–87)',
        description: 'An off-by-one race condition in medical software caused a radiation machine to give lethal doses to patients.',
        lesson: 'Off-by-one errors in safety-critical software are not just bugs — they are incidents.',
        severity: 'catastrophic',
        url: 'https://en.wikipedia.org/wiki/Therac-25',
    },
    {
        pattern: 'MISSING_INITIALIZATION',
        name: 'Ariane 5 Rocket Explosion (1996)',
        description: 'An uninitialized 64-bit float was cast to a 16-bit int, overflowing and causing the rocket to self-destruct 37 seconds after launch ($370M lost).',
        lesson: 'Never assume variables are initialized. Overflow from reused code is dangerous.',
        severity: 'catastrophic',
        url: 'https://en.wikipedia.org/wiki/Ariane_5#Notable_launches',
    },
    {
        pattern: 'ASSIGNMENT_IN_CONDITION',
        name: 'Apple goto fail; Bug (2014)',
        description: 'A duplicate `goto fail;` statement in SSL/TLS verification caused Apple devices to skip certificate validation silently for 18 months.',
        lesson: 'Code review catches single-line logic bugs. Always brace your conditions.',
        severity: 'critical',
        url: 'https://en.wikipedia.org/wiki/Unreachable_code#goto_fail',
    },
    {
        pattern: 'EMPTY_CATCH_BLOCK',
        name: 'Bank of France Silent Failure (2020)',
        description: 'Empty catch blocks in batch processing silently swallowed transaction errors for several days, causing significant financial discrepancy.',
        lesson: 'Never swallow exceptions silently. At minimum, log them.',
        severity: 'critical',
        url: null,
    },
    {
        pattern: 'INTEGER_OVERFLOW',
        name: 'Year 2038 Problem (Ongoing)',
        description: 'Unix timestamps stored as 32-bit signed integers overflow on January 19, 2038. Systems that haven\'t migrated will experience the "Y2K of Unix".',
        lesson: 'Integer overflow in time/date handling creates time bombs. Always use 64-bit time types.',
        severity: 'legendary',
        url: 'https://en.wikipedia.org/wiki/Year_2038_problem',
    },
    {
        pattern: 'UNDEFINED_BEHAVIOR',
        name: 'Heartbleed OpenSSL Bug (2014)',
        description: 'A missing bounds check in OpenSSL\'s heartbeat extension leaked private keys from millions of servers for 2 years. Rated as one of the worst bugs in internet history.',
        lesson: 'Missing bounds checks on memory reads/writes are Heartbleed-class vulnerabilities.',
        severity: 'catastrophic',
        url: 'https://en.wikipedia.org/wiki/Heartbleed',
    },
];

const DEMO_DATA = (bugs) => {
    const matches = [];
    const usedNames = new Set();
    
    bugs.forEach(bug => {
        const bugType = bug.type?.toUpperCase() || '';
        const famous = FAMOUS_BUGS.find(f => 
            bugType.includes(f.pattern.split('_')[0]) ||
            f.pattern.includes(bugType.split('_')[0]) ||
            bugType === f.pattern
        );
        if (famous && !usedNames.has(famous.name)) {
            usedNames.add(famous.name);
            matches.push({
                bugType: bug.type,
                famousBug: famous.name,
                description: famous.description,
                lesson: famous.lesson,
                severity: famous.severity,
                url: famous.url,
            });
        }
    });
    
    if (matches.length === 0) {
        matches.push({
            bugType: bugs[0]?.type || 'LOOP_CONDITION_FAILURE',
            famousBug: 'NASA Mars Climate Orbiter (1999)',
            description: FAMOUS_BUGS[0].description,
            lesson: FAMOUS_BUGS[0].lesson,
            severity: FAMOUS_BUGS[0].severity,
            url: FAMOUS_BUGS[0].url,
        });
    }
    
    return { matches };
};

router.post('/', async (req, res) => {
    try {
        const { bugs = [], language } = req.body;
        if (!bugs.length) return res.json({ matches: [] });

        if (isDemo(req)) {
            return res.json(DEMO_DATA(bugs));
        }

        const bugList = bugs.map(b => `${b.type}: ${b.message}`).join('\n');
        const result = await callAI(
            `You are a software engineering historian. Given a list of bugs, find matches to famous real-world bugs in history. 
             For each match return: bugType, famousBug (real name), description (what happened), lesson, severity (legendary/catastrophic/critical).
             Return JSON: { matches: [ { bugType, famousBug, description, lesson, severity, url } ] }`,
            `Language: ${language}\nBugs found:\n${bugList}`,
            true,
            req
        );
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;


const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

// Get access token for service account AQ. keys
async function getAccessToken(apiKey) {
  try {
    const fetch = require('node-fetch');
    // Exchange the API key for an access token using Google's token endpoint
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: apiKey,
      }),
    });
    if (response.ok) {
      const data = await response.json();
      return data.access_token;
    }
    return null;
  } catch {
    return null;
  }
}

// Call AI API (Gemini or OpenAI)
async function callAI(prompt) {
  const apiKey = process.env.AI_API_KEY;
  const apiUrl = process.env.AI_API_URL;

  if (!apiKey || apiKey === 'your_gemini_or_openai_key_here') {
    return generateMockResponse(prompt);
  }

  try {
    const fetch = require('node-fetch');

    // Gemini
    if (apiUrl && apiUrl.includes('generativelanguage.googleapis.com')) {
      const isServiceAccountKey = apiKey.startsWith('AQ.');

      let url, headers;

      if (isServiceAccountKey) {
        // Service account key — use as Bearer token directly
        url = apiUrl;
        headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'x-goog-api-key': apiKey,
        };
      } else {
        // Simple AIzaSy... key — append as query param
        url = `${apiUrl}?key=${apiKey}`;
        headers = { 'Content-Type': 'application/json' };
      }

      console.log('Calling Gemini API:', apiUrl);

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2000 },
        }),
        timeout: 30000,
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.error(`Gemini API error ${response.status}:`, errBody);
        return null;
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        console.error('Gemini empty response:', JSON.stringify(data));
        return null;
      }
      return text;

    } else {
      // OpenAI
      const response = await fetch(apiUrl || 'https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
          temperature: 0.7,
        }),
        timeout: 30000,
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.error(`OpenAI API error ${response.status}:`, errBody);
        return null;
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || null;
    }
  } catch (err) {
    console.error('AI API call failed:', err.message);
    return null;
  }
}

function generateMockResponse(prompt) {
  if (prompt.includes('SWOT')) {
    return `## SWOT Analysis

**Strengths:**
- Clear value proposition addressing a real problem
- Innovative approach using modern technology
- Strong target market identification

**Weaknesses:**
- Early-stage with limited traction
- Requires significant user adoption
- Resource constraints in initial phase

**Opportunities:**
- Growing market demand in the sector
- Potential for strategic partnerships
- Scalable business model

**Threats:**
- Established competitors with existing user bases
- Market saturation risk
- Regulatory considerations

**Readiness Score: 72/100**
Good potential. Focus on validating with early customers before scaling.`;
  }

  if (prompt.includes('Business Model Canvas')) {
    return `## Business Model Canvas

**Key Partners:** Technology providers, industry experts, early adopters

**Key Activities:** Product development, customer acquisition, platform maintenance

**Value Proposition:** Solving a critical pain point with an innovative, scalable solution

**Customer Relationships:** Direct engagement, community building, support

**Customer Segments:** Primary target market as described, with potential secondary segments

**Key Resources:** Technology platform, team expertise, data assets

**Channels:** Direct sales, digital marketing, partnerships

**Cost Structure:** Development, marketing, operations, support

**Revenue Streams:** Subscription model, transaction fees, premium features

**Readiness Score: 68/100**`;
  }

  return `## AI Analysis Report

**Summary:** Your startup idea shows promising potential in the identified market.

**Key Strengths:**
- Clear problem identification
- Feasible proposed solution
- Defined target market

**Areas for Improvement:**
- Validate assumptions with potential customers
- Define competitive differentiation clearly
- Develop go-to-market strategy

**Recommendations:**
1. Conduct customer discovery interviews
2. Build a minimum viable product (MVP)
3. Test pricing assumptions early
4. Identify and engage with key stakeholders

**Readiness Score: 70/100**

*Note: This is AI-generated decision support. Please verify all information with domain experts before making business decisions.*`;
}

function extractScore(text) {
  if (!text) return null;
  const match = text.match(/(?:readiness\s+)?score[:\s]+(\d+(?:\.\d+)?)\s*\/\s*100/i);
  if (match) return parseFloat(match[1]);
  const match2 = text.match(/(\d+(?:\.\d+)?)\s*\/\s*100/);
  if (match2) return parseFloat(match2[1]);
  return null;
}

// POST /api/ai/analyze
router.post('/analyze', authenticate, requireRole('Founder'), async (req, res) => {
  const { idea_id, type } = req.body;

  if (!idea_id || !type) {
    return res.status(400).json({ message: 'idea_id and type are required.' });
  }

  const validTypes = ['SWOT', 'BMC', 'Competitor', 'Health', 'Idea'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ message: 'Invalid analysis type.' });
  }

  try {
    const ideaResult = await pool.query(
      `SELECT i.*, s.name as startup_name FROM startup_ideas i
       JOIN startups s ON s.startup_id = i.startup_id
       WHERE i.idea_id = $1 AND s.founder_id = $2`,
      [idea_id, req.user.user_id]
    );

    if (ideaResult.rows.length === 0) {
      return res.status(404).json({ message: 'Idea not found.' });
    }

    const idea = ideaResult.rows[0];

    const base = `Startup: "${idea.startup_name}"\nProblem: ${idea.problem}\nSolution: ${idea.solution}\nTarget Market: ${idea.target_market || 'Not specified'}`;

    let prompt = '';
    if (type === 'SWOT') {
      prompt = `Perform a detailed SWOT analysis for this startup idea. Provide Strengths, Weaknesses, Opportunities, and Threats in structured format. End with a Readiness Score out of 100.\n\n${base}`;
    } else if (type === 'BMC') {
      prompt = `Generate a Business Model Canvas for this startup. Cover all 9 blocks: Key Partners, Key Activities, Value Propositions, Customer Relationships, Customer Segments, Key Resources, Channels, Cost Structure, Revenue Streams. End with a Readiness Score out of 100.\n\n${base}`;
    } else if (type === 'Competitor') {
      prompt = `Analyze the competitive landscape for this startup. Identify likely competitors, their strengths, and how this startup can differentiate. End with a Readiness Score out of 100.\n\n${base}`;
    } else if (type === 'Health') {
      prompt = `Assess the overall startup health and readiness. Evaluate problem-solution fit, market potential, feasibility, and provide actionable recommendations. End with a Readiness Score out of 100.\n\n${base}`;
    } else {
      prompt = `Analyze this startup idea. Provide key strengths, weaknesses, risks, market potential, and specific recommendations. End with a Readiness Score out of 100.\n\n${base}`;
    }

    const text = await callAI(prompt);

    if (!text) {
      return res.status(503).json({
        message: 'AI service is currently unavailable. Please try again later.',
      });
    }

    const score = extractScore(text);

    const report = await pool.query(
      `INSERT INTO ai_reports (startup_id, idea_id, type, data, score)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [idea.startup_id, idea_id, type, text, score]
    );

    await logAction(req.user.user_id, 'AI analysis generated', `Type: ${type}, Idea: ${idea_id}`, req.ip);

    res.json({ message: 'Analysis complete.', report: report.rows[0] });
  } catch (err) {
    console.error('AI analyze error:', err);
    res.status(500).json({ message: 'Server error during analysis.' });
  }
});

// GET /api/ai/reports
router.get('/reports', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startup = await pool.query(
      'SELECT startup_id FROM startups WHERE founder_id = $1',
      [req.user.user_id]
    );
    if (startup.rows.length === 0) return res.json({ reports: [] });

    const result = await pool.query(
      `SELECT r.*, i.problem FROM ai_reports r
       LEFT JOIN startup_ideas i ON i.idea_id = r.idea_id
       WHERE r.startup_id = $1 ORDER BY r.generated_at DESC`,
      [startup.rows[0].startup_id]
    );
    res.json({ reports: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/ai/reports/:id
router.get('/reports/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, s.founder_id FROM ai_reports r
       JOIN startups s ON s.startup_id = r.startup_id
       WHERE r.report_id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Report not found.' });
    }
    const report = result.rows[0];
    if (req.user.role === 'Founder' && report.founder_id !== req.user.user_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    res.json({ report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;

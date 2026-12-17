import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { GoogleGenAI } from 'npm:@google/genai@1.30.0';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_OPERATIONS = new Set([
  'improve_logbook',
  'generate_weekly_report',
  'generate_monthly_report',
  'generate_final_report',
  'grammar_improve',
  'explain_technical',
]);

const MAX_INPUT_LENGTH = 12000;
const MAX_CONTEXT_LENGTH = 1500;
const MAX_REQUESTS_PER_MINUTE = 6;
const MAX_REQUESTS_PER_HOUR = 30;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

    if (!supabaseUrl || !supabaseAnonKey || !geminiApiKey) {
      return jsonResponse(
        { error: 'Server AI configuration is incomplete.' },
        503
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Missing authorization token.' }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    // Parse & validate request body
    const body = (await req.json()) as {
      operation?: string;
      inputText?: string;
      grammarMode?: string;
      weekNumber?: number;
      monthKey?: string;
      additionalContext?: string;
      entryIds?: string[];
    };

    if (!body?.operation || !ALLOWED_OPERATIONS.has(body.operation)) {
      return jsonResponse({ error: 'Unsupported AI operation.' }, 400);
    }

    const inputText = (body.inputText ?? '').trim();
    const additionalContext = (body.additionalContext ?? '').trim();

    if (inputText.length > MAX_INPUT_LENGTH) {
      return jsonResponse(
        { error: 'Input text exceeds maximum allowed length.' },
        400
      );
    }
    if (additionalContext.length > MAX_CONTEXT_LENGTH) {
      return jsonResponse(
        { error: 'Additional context exceeds maximum allowed length.' },
        400
      );
    }

    // Per-user rate limiting using ai_usage_logs (enforced by RLS on user.id)
    const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
    const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();

    const { data: recentLogs } = await supabase
      .from('ai_usage_logs')
      .select('created_at')
      .eq('user_id', user.id)
      .gte('created_at', oneHourAgo);

    const hourlyCount = recentLogs?.length ?? 0;
    const minuteCount =
      recentLogs?.filter((l) => l.created_at >= oneMinuteAgo).length ?? 0;

    if (
      minuteCount >= MAX_REQUESTS_PER_MINUTE ||
      hourlyCount >= MAX_REQUESTS_PER_HOUR
    ) {
      return jsonResponse(
        {
          error:
            'AI request limit reached. Please wait briefly before making another request.',
        },
        429
      );
    }

    const missingInfoNotices: string[] = [];
    let prompt = '';

    const systemRules =
      'You are InternHub AI, an academic & SIWES internship writing assistant. ' +
      'STRICT RULES: Never invent activities, technical achievements, dates, attendance, or company history that the student did not supply. ' +
      'If information is missing, explicitly insert a bracketed placeholder such as [Student to supply ...] rather than guessing.';

    if (body.operation === 'improve_logbook') {
      if (inputText.length < 5) {
        return jsonResponse(
          { error: 'Provide a brief description of your activity.' },
          400
        );
      }
      prompt = `${systemRules}

Task: Rewrite the student's daily internship logbook note into clear, concise, professional logbook language. Do not add tasks they did not mention.

Student note:
"""
${inputText}
"""`;
    } else if (body.operation === 'grammar_improve') {
      if (inputText.length < 5) {
        return jsonResponse({ error: 'Provide text to improve.' }, 400);
      }
      prompt = `${systemRules}

Task: Apply writing mode "${body.grammarMode ?? 'correct_grammar'}" to the text below without introducing unsupported facts.

Text:
"""
${inputText}
"""`;
    } else if (body.operation === 'explain_technical') {
      if (inputText.length < 5) {
        return jsonResponse({ error: 'Enter a technical question.' }, 400);
      }
      prompt = `${systemRules}

Task: Explain the technical concept or activity asked about below clearly for an internship student. Clearly distinguish general technical explanation from phrasing the student could use only if they actually performed that step.

Question:
"""
${inputText}
"""`;
    } else {
      // Weekly, Monthly, or Final report generation using strictly verified DB records owned by user.id
      const [{ data: profile }, { data: internship }] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('internship_information')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

      if (!profile?.full_name) {
        missingInfoNotices.push('Student full name is not set in Profile.');
      }
      if (!internship) {
        missingInfoNotices.push(
          'Internship details (institution, course, company, dates, location) have not been completed yet.'
        );
      }

      let entriesQuery = supabase
        .from('logbook_entries')
        .select('entry_date, week_number, title, description, hours_spent')
        .eq('user_id', user.id)
        .order('entry_date', { ascending: true });

      if (Array.isArray(body.entryIds) && body.entryIds.length > 0) {
        entriesQuery = entriesQuery.in('id', body.entryIds.slice(0, 200));
      } else if (body.operation === 'generate_weekly_report' && body.weekNumber) {
        entriesQuery = entriesQuery.eq('week_number', body.weekNumber);
      } else if (body.operation === 'generate_monthly_report' && body.monthKey) {
        entriesQuery = entriesQuery
          .gte('entry_date', `${body.monthKey}-01`)
          .lte('entry_date', `${body.monthKey}-31`);
      }

      const { data: entries, error: entriesError } = await entriesQuery;
      if (entriesError) {
        return jsonResponse({ error: 'Failed to load logbook records.' }, 500);
      }
      if (!entries || entries.length === 0) {
        return jsonResponse(
          {
            error:
              'No saved logbook entries match this report scope. Save your entries first.',
          },
          400
        );
      }

      const formattedEntries = entries
        .map(
          (e) =>
            `- ${e.entry_date} (Week ${e.week_number}${e.hours_spent ? `, ${e.hours_spent} hrs` : ''}): ${e.title} — ${e.description}`
        )
        .join('\n');

      const studentFacts = `Student Name: ${profile?.full_name || '[Missing]'}
Institution: ${internship?.institution_name || '[Missing]'}
Course of Study: ${internship?.course_of_study || '[Missing]'}
Organization: ${internship?.company_name || '[Missing]'}
Location: ${internship?.location || '[Missing]'}
Internship Period: ${internship ? `${internship.start_date} to ${internship.end_date}` : '[Missing]'}`;

      if (body.operation === 'generate_weekly_report') {
        prompt = `${systemRules}

Task: Compile a structured Weekly Internship Report strictly from the verified student records below.
Required markdown sections:
# Weekly Overview
# Activities Performed
# Technical Knowledge Acquired
# Skills Developed
${additionalContext ? '# Challenges\n' : ''}# Conclusion

Verified Student Metadata:
${studentFacts}

Verified Logbook Entries:
${formattedEntries}

Student-supplied additional context/challenges:
${additionalContext || 'None supplied'}`;
      } else if (body.operation === 'generate_monthly_report') {
        prompt = `${systemRules}

Task: Compile a structured Monthly Internship Report for ${body.monthKey ?? 'the selected month'} strictly from the verified student records below.
Required markdown sections:
# Monthly Overview
# Activities Performed
# Technical Knowledge & Skills Developed
# Summary & Next Steps

Verified Student Metadata:
${studentFacts}

Verified Logbook Entries:
${formattedEntries}

Student-supplied notes:
${additionalContext || 'None supplied'}`;
      } else {
        prompt = `${systemRules}

Task: Compile a comprehensive Final Internship / SIWES Report strictly from the verified records below. Do NOT invent company history or unrecorded work; mark missing organizational background clearly for the student to fill in.
Required markdown sections:
# Introduction
# Organization Background
# Internship Objectives
# Activities Performed
# Technical Knowledge Acquired
# Skills Developed
# Challenges Encountered
# Solutions and Lessons Learned
# Conclusion
# Recommendations

Verified Student Metadata:
${studentFacts}

Verified Logbook Entries:
${formattedEntries}

Student-supplied context:
${additionalContext || 'None supplied'}`;
      }
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const result = await ai.models.generateContent({
      model: geminiModel,
      contents: prompt,
    });

    const generatedText = result.text?.trim();
    if (!generatedText) {
      return jsonResponse(
        { error: 'AI model returned an empty response.' },
        502
      );
    }

    await supabase.from('ai_usage_logs').insert({
      user_id: user.id,
      operation: body.operation,
      model: geminiModel,
    });

    return jsonResponse({
      content: generatedText,
      model: geminiModel,
      aiAssisted: true,
      missingInfoNotices,
      disclaimer:
        'AI-assisted draft based strictly on your saved records. Review and edit before finalizing.',
    });
  } catch (err) {
    console.error('gemini-assistant failure:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse(
      { error: 'Unable to process AI request at this time.' },
      500
    );
  }
});
import { useState } from 'react';
import { BookOpenCheck, Copy, Sparkles, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { invokeGeminiAssistant } from '@/services/geminiService';
import type { GrammarMode } from '@/types/app';

export function AiAssistantPage() {
  const { showToast } = useToast();
  const isOnline = useNetworkStatus();

  const [tool, setTool] = useState<'grammar' | 'technical'>('grammar');
  const [grammarMode, setGrammarMode] =
    useState<GrammarMode>('correct_grammar');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRun = async () => {
    if (!isOnline) {
      setErrorMsg(
        'Gemini AI requires an internet connection. Reconnect to generate suggestions.'
      );
      return;
    }
    if (inputText.trim().length < 5) {
      setErrorMsg('Enter at least 5 characters for Gemini to process.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const response = await invokeGeminiAssistant({
        operation: tool === 'grammar' ? 'grammar_improve' : 'explain_technical',
        grammarMode: tool === 'grammar' ? grammarMode : undefined,
        inputText,
      });
      setOutputText(response.content);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'AI request failed. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {!isOnline && (
        <Card className="flex items-center gap-3 border-amber-500/30 bg-[var(--ih-warning-soft)] text-xs text-[var(--ih-warning)]">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            You are currently offline. Gemini AI requests are paused until you
            reconnect, while your saved logbook and report drafts remain editable.
          </span>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-1.5">
        <button
          type="button"
          onClick={() => setTool('grammar')}
          className={`min-h-10 rounded-xl px-3 text-xs font-bold transition-colors ${
            tool === 'grammar'
              ? 'bg-[var(--ih-primary)] text-white'
              : 'text-[var(--ih-text-secondary)]'
          }`}
        >
          Grammar &amp; Writing
        </button>
        <button
          type="button"
          onClick={() => setTool('technical')}
          className={`min-h-10 rounded-xl px-3 text-xs font-bold transition-colors ${
            tool === 'technical'
              ? 'bg-[var(--ih-primary)] text-white'
              : 'text-[var(--ih-text-secondary)]'
          }`}
        >
          Technical Explainer
        </button>
      </div>

      <Card className="space-y-4">
        {tool === 'grammar' ? (
          <Select
            label="Improvement Mode"
            value={grammarMode}
            onChange={(e) => setGrammarMode(e.target.value as GrammarMode)}
          >
            <option value="correct_grammar">Correct Grammar &amp; Spelling</option>
            <option value="improve_clarity">Improve Sentence Clarity</option>
            <option value="professional_tone">Make Tone Professional</option>
            <option value="simplify_technical">
              Simplify Technical Explanation
            </option>
            <option value="expand_description">
              Expand Description (No Invented Claims)
            </option>
          </Select>
        ) : (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--ih-primary-soft)] p-3 text-xs text-[var(--ih-primary)]">
            <BookOpenCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Ask about any technical concept, tool, or procedure from your
              internship. Explanations distinguish between general concepts and
              work you personally performed.
            </span>
          </div>
        )}

        <Textarea
          label={
            tool === 'grammar'
              ? 'Your Draft Text'
              : 'Technical Concept or Activity Question'
          }
          rows={5}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
        />

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-[var(--ih-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--ih-danger)]"
          >
            {errorMsg}
          </div>
        )}

        <Button
          fullWidth
          loading={loading}
          disabled={!isOnline}
          leftIcon={<Sparkles className="h-4 w-4" />}
          onClick={() => void handleRun()}
        >
          {tool === 'grammar'
            ? 'Improve Text with Gemini'
            : 'Explain Concept with Gemini'}
        </Button>
      </Card>

      {outputText && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="primary">AI-Assisted Output (Editable)</Badge>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(outputText);
                showToast('Copied to clipboard.', 'success');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ih-primary)] hover:underline"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
          </div>
          <Textarea
            label=""
            rows={8}
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
          />
        </Card>
      )}
    </div>
  );
}
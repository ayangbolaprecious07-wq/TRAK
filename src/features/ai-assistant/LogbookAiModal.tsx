import { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { invokeGeminiAssistant } from '@/services/geminiService';

interface LogbookAiModalProps {
  open: boolean;
  onClose: () => void;
  initialText: string;
  onApply: (improvedText: string) => void;
}

export function LogbookAiModal({
  open,
  onClose,
  initialText,
  onApply,
}: LogbookAiModalProps) {
  const { showToast } = useToast();
  const isOnline = useNetworkStatus();
  const [draftInput, setDraftInput] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraftInput(initialText);
    setAiResult('');
    setErrorMsg(null);
  }, [open, initialText]);

  const handleGenerate = async () => {
    if (!isOnline) {
      setErrorMsg(
        'You are offline. Connect to the internet to use Gemini AI assistance.'
      );
      return;
    }
    if (draftInput.trim().length < 5) {
      setErrorMsg(
        'Enter a brief summary of what you actually did today (at least 5 characters).'
      );
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const response = await invokeGeminiAssistant({
        operation: 'improve_logbook',
        inputText: draftInput,
      });
      setAiResult(response.content);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Gemini AI.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!aiResult) return;
    await navigator.clipboard.writeText(aiResult);
    showToast('Copied improved text.', 'success');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Daily Logbook Assistant"
      subtitle="Refines your actual notes into clear, professional logbook language."
    >
      <div className="space-y-4">
        <Textarea
          label="What did you actually work on?"
          rows={4}
          value={draftInput}
          onChange={(e) => setDraftInput(e.target.value)}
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
          leftIcon={
            aiResult ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )
          }
          onClick={() => void handleGenerate()}
        >
          {aiResult ? 'Regenerate Suggestion' : 'Improve Writing'}
        </Button>

        {aiResult && (
          <div className="space-y-2.5 border-t border-[var(--ih-border)] pt-3">
            <div className="flex items-center justify-between">
              <Badge variant="primary">AI-Assisted Suggestion (Editable)</Badge>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ih-primary)] hover:underline"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>

            <Textarea
              label=""
              rows={5}
              value={aiResult}
              onChange={(e) => setAiResult(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                leftIcon={<Check className="h-4 w-4" />}
                onClick={() => onApply(aiResult)}
              >
                Use in Logbook
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
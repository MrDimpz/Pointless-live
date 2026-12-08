import React, { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FastForward,
  Plus,
  Radio,
  RotateCcw,
  Sliders,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import type {
  GameConfig,
  PointlessAnswer,
  PointlessQuestion,
  RemotePlayerInfo,
  RoundKind,
} from '../types/game';

interface HostDrawerProps {
  open: boolean;
  onClose: () => void;
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  roomCode: string | null;
  remotePlayers: RemotePlayerInfo[];
  onKickRemotePlayer: (playerId: string) => void;
  onForceRevealNow: () => void;
  onLoadCustomQuestion: (q: PointlessQuestion) => void;
  onRestartShow: () => void;
  onReturnToSetup: () => void;
}

export const HostDrawer: React.FC<HostDrawerProps> = ({
  open,
  onClose,
  config,
  onChangeConfig,
  roomCode,
  remotePlayers,
  onKickRemotePlayer,
  onForceRevealNow,
  onLoadCustomQuestion,
  onRestartShow,
  onReturnToSetup,
}) => {
  const [copied, setCopied] = useState(false);
  const [customKind, setCustomKind] = useState<RoundKind>('OPEN');
  const [customTitle, setCustomTitle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [customRows, setCustomRows] = useState<Array<{ clue: string; text: string; score: string }>>([
    { clue: '', text: '', score: '65' },
    { clue: '', text: '', score: '32' },
    { clue: '', text: '', score: '14' },
    { clue: '', text: '', score: '4' },
    { clue: '', text: '', score: '0' },
  ]);
  const [customError, setCustomError] = useState<string | null>(null);

  if (!open) return null;

  const joinUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}/?join=${roomCode}`
      : '';

  const copyLink = () => {
    if (!joinUrl) return;
    navigator.clipboard?.writeText(joinUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLoadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = customPrompt.trim();
    if (!prompt) {
      setCustomError('Enter a question prompt first.');
      return;
    }

    const valid = customRows
      .map((r, idx) => ({
        id: `custom-ans-${Date.now()}-${idx}`,
        clue: customKind === 'BOARD' || customKind === 'HEAD_TO_HEAD' ? r.clue.trim() || `Clue ${idx + 1}` : undefined,
        text: r.text.trim(),
        score: Math.max(0, Math.min(99, Number(r.score) || 0)),
        aliases: [],
      }))
      .filter((r) => r.text.length > 0);

    if (valid.length < 3) {
      setCustomError('Add at least 3 valid answers (including at least one 0-point answer!).');
      return;
    }

    const answers: PointlessAnswer[] = valid;
    const question: PointlessQuestion = {
      id: `custom-q-${Date.now()}`,
      kind: customKind,
      category: 'Custom Live Round',
      title: customTitle.trim() || 'Host Custom Question',
      prompt,
      surveyLine: 'Custom 100-person survey loaded live by the studio host.',
      cohostNote: 'Custom host survey round.',
      answers,
      botWrongGuesses: ['Pass', 'No Idea', 'Blank'],
    };

    setCustomError(null);
    onLoadCustomQuestion(question);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-label="Host Studio Controls"
    >
      <div
        className="w-full max-w-md bg-[#0E1338] text-white border-l border-[#F6C915]/30 h-full overflow-y-auto pl-scroll p-5 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#F6C915]" />
            <h2 className="font-pl-display text-xl font-bold uppercase tracking-wide">
              Host Controls
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close host drawer"
            className="w-8 h-8 rounded-lg bg-[#1A2259] hover:bg-[#25317D] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Broadcast Actions */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-200/80">
            Broadcast Pacing
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onForceRevealNow();
                onClose();
              }}
              className="py-2.5 px-3 rounded-xl bg-[#1E2B75] hover:bg-[#2A3CA1] border border-blue-400/35 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5 text-[#FFE47A]" />
              <span>Force Reveal Now</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onRestartShow();
                onClose();
              }}
              className="py-2.5 px-3 rounded-xl bg-[#1A2252] hover:bg-[#253175] border border-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart Show</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onReturnToSetup();
              onClose();
            }}
            className="w-full py-2 px-3 rounded-xl bg-white/6 hover:bg-white/10 border border-white/12 text-xs font-semibold text-blue-200 cursor-pointer"
          >
            Return to Studio Setup
          </button>
        </div>

        {/* Live Room Panel */}
        {roomCode && (
          <div className="rounded-xl bg-[#090D26] border border-emerald-400/30 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Radio className="w-3.5 h-3.5" />
                <span>Live Room: {roomCode}</span>
              </div>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A2464] text-[11px] font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy Join URL'}</span>
              </button>
            </div>

            {remotePlayers.length === 0 ? (
              <p className="text-xs text-blue-200/70">No remote players connected yet.</p>
            ) : (
              <div className="space-y-1.5">
                {remotePlayers.map((rp) => (
                  <div
                    key={rp.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#121840] px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-semibold truncate">
                      {rp.name} {!rp.connected && '(Offline)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onKickRemotePlayer(rp.id)}
                      className="text-red-300 hover:text-red-200 p-1 cursor-pointer"
                      aria-label={`Remove ${rp.name}`}
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timer Adjustment */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-200/80">
            Pass Timer (Seconds)
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {[15, 20, 30, 45].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onChangeConfig({ ...config, guessTimer: sec })}
                className={`py-2 rounded-lg border font-pl-mono text-xs font-bold cursor-pointer ${
                  config.guessTimer === sec
                    ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                    : 'bg-[#090D26] border-white/12 text-blue-200'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Custom Pointless Question Builder (Feud Live HostDrawer Feature) */}
        <form onSubmit={handleLoadCustom} className="space-y-3 border-t border-white/12 pt-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFE47A]">
            <Edit3 className="w-3.5 h-3.5" />
            <span>Inject Custom Pointless Question</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCustomKind('OPEN')}
              className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                customKind === 'OPEN'
                  ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                  : 'bg-[#090D26] border-white/12 text-blue-200'
              }`}
            >
              Open Category
            </button>
            <button
              type="button"
              onClick={() => setCustomKind('BOARD')}
              className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                customKind === 'BOARD'
                  ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                  : 'bg-[#090D26] border-white/12 text-blue-200'
              }`}
            >
              Board Clues
            </button>
          </div>

          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Round Title (e.g. Classic Video Games)"
            className="w-full rounded-lg bg-[#090D26] border border-blue-400/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F6C915]"
          />
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Question Prompt (e.g. Name a Nintendo 64 launch title)"
            className="w-full rounded-lg bg-[#090D26] border border-blue-400/25 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F6C915]"
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-blue-200/75">
              <span>Answers &amp; 100-Person Scores (0 = Pointless!)</span>
              <button
                type="button"
                onClick={() =>
                  setCustomRows((prev) => [...prev, { clue: '', text: '', score: '0' }])
                }
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Row
              </button>
            </div>
            {customRows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                {customKind === 'BOARD' && (
                  <input
                    type="text"
                    value={row.clue}
                    onChange={(e) =>
                      setCustomRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, clue: e.target.value } : r))
                      )
                    }
                    placeholder="Clue"
                    className="w-24 rounded-lg bg-[#090D26] border border-white/12 px-2 py-1.5 text-xs text-white"
                  />
                )}
                <input
                  type="text"
                  value={row.text}
                  onChange={(e) =>
                    setCustomRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, text: e.target.value } : r))
                    )
                  }
                  placeholder={`Answer #${idx + 1}`}
                  className="flex-1 min-w-0 rounded-lg bg-[#090D26] border border-white/12 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={row.score}
                  onChange={(e) =>
                    setCustomRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, score: e.target.value } : r))
                    )
                  }
                  className="w-14 rounded-lg bg-[#090D26] border border-white/12 px-2 py-1.5 text-xs font-pl-mono text-center text-[#FFE47A]"
                />
                {customRows.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setCustomRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-red-300 hover:text-red-200 cursor-pointer"
                    aria-label="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {customError && <p className="text-xs text-red-300 font-semibold">{customError}</p>}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#F6C915] hover:bg-[#FFE066] text-[#1A0D00] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Load Custom Round Live
          </button>
        </form>
      </div>
    </div>
  );
};

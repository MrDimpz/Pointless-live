import React from 'react';
import {
  Bot,
  Check,
  Copy,
  Moon,
  Play,
  Radio,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { POINTLESS_CATEGORIES, QUESTION_BANK } from '../data/questions';
import type { GameConfig, GameMode, RemotePlayerInfo } from '../types/game';

const STAGE_IMG = '/src/assets/images/pointless_studio_stage_1796744154563.jpg';

interface SetupScreenProps {
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  roomCode: string | null;
  remotePlayers: RemotePlayerInfo[];
  onCreateLiveRoom: () => void;
  onStartShow: () => void;
  onOpenJoinMode: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  config,
  onChangeConfig,
  roomCode,
  remotePlayers,
  onCreateLiveRoom,
  onStartShow,
  onOpenJoinMode,
  darkMode,
  onToggleDarkMode,
  muted,
  onToggleMute,
}) => {
  const [copiedLink, setCopiedLink] = React.useState(false);

  const update = <K extends keyof GameConfig>(key: K, value: GameConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const setMode = (mode: GameMode) => {
    update('mode', mode);
    if (mode === 'live' && !roomCode) {
      onCreateLiveRoom();
    }
  };

  const toggleCategory = (cat: string) => {
    const exists = config.selectedCategories.includes(cat);
    const next = exists
      ? config.selectedCategories.filter((c) => c !== cat)
      : [...config.selectedCategories, cat];
    update('selectedCategories', next);
  };

  const joinUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}/?join=${roomCode}`
      : '';

  const handleCopyJoinLink = () => {
    if (!joinUrl) return;
    navigator.clipboard?.writeText(joinUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className={`pointless-root min-h-dvh flex flex-col transition-colors ${
        darkMode ? 'pl-stage-dark' : 'pl-stage-light'
      }`}
    >
      {/* Top Studio Header (Clean 3-zone contract) */}
      <header
        className={`w-full border-b px-4 sm:px-6 py-3 flex items-center justify-between gap-8 backdrop-blur-md ${
          darkMode
            ? 'border-[#F6C915]/25 bg-[#0A0D29]/90'
            : 'border-slate-200 bg-white/90'
        }`}
      >
        <span className="font-pl-display text-xl sm:text-2xl font-bold tracking-wider uppercase whitespace-nowrap shrink-0">
          POINTLESS <span className="text-[#F6C915]">LIVE</span>
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <a
            href="#rules"
            className={`transition-colors whitespace-nowrap shrink-0 ${
              darkMode ? 'text-blue-200 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            How to Play
          </a>
          <a
            href="#studio-setup"
            className={`transition-colors whitespace-nowrap shrink-0 ${
              darkMode ? 'text-blue-200 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Studio Setup
          </a>
          <button
            type="button"
            onClick={onOpenJoinMode}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              darkMode ? 'text-blue-200 hover:text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Join a Room
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
              darkMode
                ? 'bg-[#141A47] hover:bg-[#1D2663] border-[#F6C915]/30 text-[#FFE47A]'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
              darkMode
                ? 'bg-[#141A47] hover:bg-[#1D2663] border-[#F6C915]/30 text-[#FFE47A]'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenJoinMode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A2464] hover:bg-[#243285] border border-blue-400/35 text-xs font-bold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#FFE47A]" />
            <span>Player Join</span>
          </button>
        </div>
      </header>

      {/* Main Split Stage Setup (Feud Live 12-Col Layout) */}
      <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Broadcast Brand Story, Studio Visual & Rules */}
        <section id="rules" className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div
              className={`flex items-center gap-2 text-xs font-bold tracking-wider uppercase ${
                darkMode ? 'text-[#FFE47A]' : 'text-blue-700'
              }`}
            >
              <span>100 People · 100 Seconds</span>
              <span aria-hidden="true">·</span>
              <span>Lowest Score Wins</span>
            </div>
            <h1 className="font-pl-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.06] text-balance uppercase">
              Aim for Zero: Find the Pointless Answer
            </h1>
            <p
              className={`text-sm sm:text-base leading-relaxed ${
                darkMode ? 'text-blue-100/85' : 'text-slate-600'
              }`}
            >
              Play the BBC-inspired studio quiz solo against rival pairs, host live multiplayer
              rooms from any phone or tab, or run a live audience broadcast with full host controls.
            </p>
          </div>

          {/* Studio Stage Preview Card with Measured Scrim */}
          <div className="relative rounded-2xl overflow-hidden border border-[#F6C915]/35 aspect-[16/9] bg-[#0B0F2E]">
            <img
              src={STAGE_IMG}
              alt="Pointless Live television quiz studio stage"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07091C]/90 via-[#07091C]/25 to-transparent flex items-end p-4">
              <div className="text-white">
                <p className="font-pl-display text-lg font-bold tracking-wide uppercase">
                  Studio One Broadcast Floor
                </p>
                <p className="text-xs text-blue-200/90">
                  {QUESTION_BANK.length} curated 100-person surveys · {POINTLESS_CATEGORIES.length} categories
                </p>
              </div>
            </div>
          </div>

          {/* 3 Numbered Pointless Show Rules */}
          <div
            className={`space-y-4 pt-4 border-t ${
              darkMode ? 'border-white/12' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#141D57] border border-[#F6C915]/50 flex items-center justify-center font-pl-display font-bold text-[#FFE47A] shrink-0">
                1
              </div>
              <div>
                <h2 className="text-sm font-bold">The 100-to-0 Countdown Column</h2>
                <p
                  className={`text-xs sm:text-sm mt-0.5 leading-relaxed ${
                    darkMode ? 'text-blue-200/80' : 'text-slate-600'
                  }`}
                >
                  Every correct answer counts down to how many of our 100 panellists gave it. Wrong
                  answers slam the Red X for 100 points. A 0-point Pointless answer adds £250 to the
                  Jackpot.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#141D57] border border-[#F6C915]/50 flex items-center justify-center font-pl-display font-bold text-[#FFE47A] shrink-0">
                2
              </div>
              <div>
                <h2 className="text-sm font-bold">Elimination Rounds &amp; Head-to-Head</h2>
                <p
                  className={`text-xs sm:text-sm mt-0.5 leading-relaxed ${
                    darkMode ? 'text-blue-200/80' : 'text-slate-600'
                  }`}
                >
                  Survive Open Category and 3D Clue Board rounds by avoiding the highest score, then
                  win a Best-of-3 Head-to-Head to claim the Pointless Trophy.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#141D57] border border-[#F6C915]/50 flex items-center justify-center font-pl-display font-bold text-[#FFE47A] shrink-0">
                3
              </div>
              <div>
                <h2 className="text-sm font-bold">The Jackpot Final</h2>
                <p
                  className={`text-xs sm:text-sm mt-0.5 leading-relaxed ${
                    darkMode ? 'text-blue-200/80' : 'text-slate-600'
                  }`}
                >
                  Choose 1 of 3 Final Categories and lock in 3 answers before time runs out. If even
                  one drops all the way to ZERO, you win the entire Jackpot.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Host Configuration Card in Brushed Gold Bezel */}
        <section id="studio-setup" className="lg:col-span-7">
          <div className="pl-gold-bezel rounded-2xl p-[3px]">
            <div className="bg-gradient-to-b from-[#171F57] via-[#10143B] to-[#0B0D27] text-white rounded-[14px] p-5 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#F6C915]" />
                  <h2 className="font-pl-display text-xl font-bold uppercase tracking-wide text-white">
                    Host Studio Setup
                  </h2>
                </div>
                <span className="text-xs text-blue-200/80 tabular-nums">
                  {QUESTION_BANK.length} Surveys · {POINTLESS_CATEGORIES.length} Categories + Custom
                </span>
              </div>

              {/* 3 Game Modes (Feud Live Template Pattern) */}
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-blue-50">Game Mode</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMode('simulated')}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      config.mode === 'simulated'
                        ? 'bg-[#212D78] border-[#F6C915] shadow-[0_0_24px_-6px_rgba(246,201,21,0.45)]'
                        : 'bg-[#0F143A]/90 border-white/12 hover:border-[#F6C915]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Bot
                        className={`w-4 h-4 shrink-0 ${
                          config.mode === 'simulated' ? 'text-[#FFE47A]' : 'text-blue-200'
                        }`}
                      />
                      <span className="font-bold text-sm text-white">Simulated Studio</span>
                    </div>
                    <p className="text-xs text-blue-200/80 mt-1.5 leading-snug">
                      Play solo against 3 studio contestant pairs with realistic scores.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('live')}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      config.mode === 'live'
                        ? 'bg-[#212D78] border-[#F6C915] shadow-[0_0_24px_-6px_rgba(246,201,21,0.45)]'
                        : 'bg-[#0F143A]/90 border-white/12 hover:border-[#F6C915]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Radio
                        className={`w-4 h-4 shrink-0 ${
                          config.mode === 'live' ? 'text-emerald-400' : 'text-blue-200'
                        }`}
                      />
                      <span className="font-bold text-sm text-white">Live Room</span>
                    </div>
                    <p className="text-xs text-blue-200/80 mt-1.5 leading-snug">
                      Real-time room code for friends or stream viewers on phones &amp; tabs.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('host')}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      config.mode === 'host'
                        ? 'bg-[#212D78] border-[#F6C915] shadow-[0_0_24px_-6px_rgba(246,201,21,0.45)]'
                        : 'bg-[#0F143A]/90 border-white/12 hover:border-[#F6C915]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Users
                        className={`w-4 h-4 shrink-0 ${
                          config.mode === 'host' ? 'text-cyan-300' : 'text-blue-200'
                        }`}
                      />
                      <span className="font-bold text-sm text-white">Host / Local</span>
                    </div>
                    <p className="text-xs text-blue-200/80 mt-1.5 leading-snug">
                      Enter answers manually or bulk-paste chat guesses for local teams.
                    </p>
                  </button>
                </div>
              </div>

              {/* Live Room Lobby Box (Shown when Live Room mode selected) */}
              {config.mode === 'live' && (
                <div className="rounded-xl bg-[#090E29] border border-emerald-400/35 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        Live Multiplayer Room Ready
                      </p>
                      <p className="text-xs text-blue-200/80 mt-0.5">
                        Share this code or link so players can join on their devices.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="px-3.5 py-1.5 rounded-lg bg-[#141D57] border border-[#F6C915]/60 font-pl-mono text-xl font-extrabold tracking-widest text-[#FFE47A]">
                        {roomCode || '....'}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyJoinLink}
                        disabled={!roomCode}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F2C7A] hover:bg-[#2A3B9E] border border-blue-400/35 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-blue-200/80">
                      Connected contestants: <strong className="text-white">{remotePlayers.length}</strong>
                      {remotePlayers.length < 2 && ' (studio bots will fill remaining podiums up to 4)'}
                    </span>
                    {remotePlayers.length > 0 && (
                      <span className="text-cyan-300 font-semibold truncate max-w-full">
                        {remotePlayers.map((p) => p.name).join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Contestant Name + Format */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="human-name" className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                    {config.mode === 'host' ? 'Podium 1 Team Name' : 'Your Contestant / Pair Name'}
                  </label>
                  <input
                    id="human-name"
                    type="text"
                    maxLength={28}
                    value={config.humanName}
                    onChange={(e) => update('humanName', e.target.value)}
                    placeholder="e.g. Alex & Sam"
                    className="w-full rounded-xl bg-[#090D26] border border-blue-400/30 focus:border-[#F6C915] focus:outline-none px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-blue-300/45"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                    Show Format
                  </span>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#090D26] border border-blue-400/25">
                    <button
                      type="button"
                      onClick={() => update('format', 'full')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        config.format === 'full'
                          ? 'bg-[#223082] text-[#FFE47A] shadow-xs'
                          : 'text-blue-200/75 hover:text-white'
                      }`}
                    >
                      Full 4-Round TV Show
                    </button>
                    <button
                      type="button"
                      onClick={() => update('format', 'quick')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        config.format === 'quick'
                          ? 'bg-[#223082] text-[#FFE47A] shadow-xs'
                          : 'text-blue-200/75 hover:text-white'
                      }`}
                    >
                      Quick 2-Round Show
                    </button>
                  </div>
                </div>
              </div>

              {/* Timers & Jackpot */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                    Pass Timer
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[20, 30, 45].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => update('guessTimer', sec)}
                        className={`py-2 rounded-lg border text-xs font-pl-mono font-bold cursor-pointer transition-colors ${
                          config.guessTimer === sec
                            ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                            : 'bg-[#090D26] border-white/12 text-blue-200 hover:border-blue-400/40'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                    Final Clock
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[45, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => update('finalTimer', sec)}
                        className={`py-2 rounded-lg border text-xs font-pl-mono font-bold cursor-pointer transition-colors ${
                          config.finalTimer === sec
                            ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                            : 'bg-[#090D26] border-white/12 text-blue-200 hover:border-blue-400/40'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                    Starting Jackpot
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1000, 2500, 5000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => update('startingJackpot', amt)}
                        className={`py-2 rounded-lg border text-xs font-pl-mono font-bold cursor-pointer transition-colors ${
                          config.startingJackpot === amt
                            ? 'bg-[#223082] border-[#F6C915] text-[#FFE47A]'
                            : 'bg-[#090D26] border-white/12 text-blue-200 hover:border-blue-400/40'
                        }`}
                      >
                        £{amt >= 1000 ? `${amt / 1000}k` : amt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Filter Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-blue-200">
                    Question Categories
                  </span>
                  <button
                    type="button"
                    onClick={() => update('selectedCategories', [])}
                    className="text-cyan-300 hover:text-cyan-200 font-semibold cursor-pointer"
                  >
                    {config.selectedCategories.length === 0 ? 'All Selected' : 'Reset to All'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POINTLESS_CATEGORIES.map((cat) => {
                    const active = config.selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#F6C915] border-[#FFF2B2] text-[#1A0D00] font-bold'
                            : 'bg-[#0A0F2C] border-blue-400/25 text-blue-100 hover:border-blue-300/60'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={onStartShow}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#F6C915] via-[#FFD84D] to-[#E5A90A] hover:brightness-105 text-[#1A0D00] font-pl-display text-xl font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_12px_30px_-10px_rgba(246,201,21,0.65)] cursor-pointer transition-all"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start Pointless Show</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

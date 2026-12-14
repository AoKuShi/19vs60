const STORAGE_KEY = '19vs60_save_v1';

export function createDefaultSave() {
  return {
    schemaVersion: 1,
    progressStage: 0,     // DAT1: 0~3 (Lv1~4), 4 (TWINS unlocked), 5 (Betting unlocked)
    bettingScore: 100,    // DAT4: >= 100 between games, 0.. allowed mid-match
    aiSpeedBonus: 0,      // DAT6: 0, 20, 30, 35, 40
    bettingMilestone: 0,  // DAT7: 0~5
    twinsKey: 0,          // DAT8: 6-digit key (digits 1~6)
    highScore: 0,         // DAT9
    scalePreset: 0,       // DAT10: 0 = auto fit, 1..5 = manual scale options
    totalBettingGames: 0, // DAT11
    creditsShownOnce: false, // DAT12
    soundMuted: false,
    soundVolume: 100,     // 0..100
    speedMode: 'auto',    // 'auto' | 'max' (max requires progressStage >= 5)
    language: null,       // null = auto-detect from browser, or 'ko' | 'ja' | 'en'
    rulebookCleared: false,
    rulebookIntroShown: false,
  };
}

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const i = Math.floor(n);
  if (i < min) return min;
  if (i > max) return max;
  return i;
}

export function sanitizeSaveData(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  let twinsKey = clampInt(raw.twinsKey, 0, 666666, 0);
  if (twinsKey !== 0) {
    const s = String(twinsKey);
    if (!/^[1-6]{6}$/.test(s)) {
      twinsKey = 0;
    }
  }

  const progressStage = clampInt(raw.progressStage, 0, 5, def.progressStage);
  const language = ['ko', 'ja', 'en'].includes(raw.language) ? raw.language : null;
  const rulebookCleared = Boolean(raw.rulebookCleared);
  const soundVolume = clampInt(raw.soundVolume, 0, 100, def.soundVolume);
  const speedMode = progressStage >= 5 && raw.speedMode === 'max' ? 'max' : 'auto';

  return {
    schemaVersion: 1,
    progressStage,
    // Allow 0..999999999999 so mid-game bets or settings saves never silently reset bettingScore to 100.
    // Minimum 100 floor is enforced strictly at game boundaries (load/import/new-game/match-end).
    bettingScore: clampInt(raw.bettingScore, 0, 999999999999, def.bettingScore),
    aiSpeedBonus: clampInt(raw.aiSpeedBonus, 0, 40, def.aiSpeedBonus),
    bettingMilestone: clampInt(raw.bettingMilestone, 0, 5, def.bettingMilestone),
    twinsKey,
    highScore: clampInt(raw.highScore, 0, 999999999999, def.highScore),
    scalePreset: clampInt(raw.scalePreset, 0, 5, def.scalePreset),
    totalBettingGames: clampInt(raw.totalBettingGames, 0, 999999999, def.totalBettingGames),
    creditsShownOnce: Boolean(raw.creditsShownOnce),
    soundMuted: Boolean(raw.soundMuted),
    soundVolume,
    speedMode,
    language,
    rulebookCleared,
    rulebookIntroShown: Boolean(raw.rulebookIntroShown || rulebookCleared),
  };
}

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      if (!text) return createDefaultSave();
      const parsed = JSON.parse(text);
      const clean = sanitizeSaveData(parsed);
      // Fresh app boot starts outside any active betting match: enforce game-level 100 floor
      if (clean.bettingScore < 100) {
        clean.bettingScore = 100;
      }
      return clean;
    } catch {
      return createDefaultSave();
    }
  }

  save() {
    try {
      this.data = sanitizeSaveData(this.data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  exportToFile() {
    const now = new Date();
    const ymd = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('');
    const payload = JSON.stringify(this.data, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `19vs60-save-${ymd}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async importFromFile(file, messages = {}) {
    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(messages.invalidJson || '올바른 JSON 세이브 파일이 아닙니다.');
    }
    if (!parsed || typeof parsed !== 'object' || !('progressStage' in parsed || 'bettingScore' in parsed)) {
      throw new Error(messages.invalidSchema || '19vs60 세이브 데이터 형식이 아닙니다.');
    }
    this.data = sanitizeSaveData(parsed);
    // Import always returns to title screen (game boundary): enforce game-level 100 floor
    if (this.data.bettingScore < 100) {
      this.data.bettingScore = 100;
    }
    this.save();
    return this.data;
  }
}

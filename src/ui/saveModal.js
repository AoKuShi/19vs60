const STAGE_LABELS = [
  'Stage 0 (Lv.1 도전 중)',
  'Stage 1 (Lv.2 도전 중)',
  'Stage 2 (Lv.3 도전 중)',
  'Stage 3 (Lv.4 도전 중)',
  'Stage 4 (Lv.4 클리어 · 히든 해금)',
  'Stage 5 (THE TWINS 격파 · 배팅모드 해금)',
];

export class SaveModal {
  constructor({ modalEl, saveManager, onAfterImport, onAfterReset, onReturnMain }) {
    this.modalEl = modalEl;
    this.saveManager = saveManager;
    this.onAfterImport = onAfterImport;
    this.onAfterReset = onAfterReset;
    this.onReturnMain = onReturnMain;

    this._open = false;
    this._resetArmed = false;

    this.summaryEl = modalEl.querySelector('#save-summary');
    this.msgEl = modalEl.querySelector('#save-msg');
    this.fileInput = modalEl.querySelector('#save-file-input');
    this.resetBtn = modalEl.querySelector('#btn-reset-save');

    modalEl.querySelector('#btn-close-modal').addEventListener('click', () => this.close());
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) this.close();
    });

    modalEl.querySelector('#btn-export-save').addEventListener('click', () => {
      this.saveManager.exportToFile();
      this._setMessage('세이브 파일(.json)을 다운로드했습니다.', 'ok');
    });

    modalEl.querySelector('#btn-import-save').addEventListener('click', () => {
      this.fileInput.value = '';
      this.fileInput.click();
    });

    this.fileInput.addEventListener('change', async () => {
      const file = this.fileInput.files?.[0];
      if (!file) return;
      try {
        await this.saveManager.importFromFile(file);
        this.renderSummary();
        this._setMessage('세이브 데이터를 성공적으로 불러왔습니다!', 'ok');
        this.onAfterImport?.();
      } catch (err) {
        this._setMessage(err.message || '세이브 파일을 불러오지 못했습니다.', 'err');
      }
    });

    modalEl.querySelector('#btn-return-main').addEventListener('click', () => {
      this.onReturnMain?.();
      this.close();
    });

    this.resetBtn.addEventListener('click', () => {
      if (!this._resetArmed) {
        this._resetArmed = true;
        this.resetBtn.textContent = '정말 초기화할까요? (한 번 더 클릭)';
        this.resetBtn.classList.add('armed');
        return;
      }
      this.saveManager.reset();
      this._resetArmed = false;
      this.resetBtn.textContent = '저장 데이터 초기화';
      this.resetBtn.classList.remove('armed');
      this.renderSummary();
      this._setMessage('모든 게임 데이터가 초기 상태로 리셋되었습니다.', 'ok');
      this.onAfterReset?.();
    });

    window.addEventListener('keydown', (e) => {
      if (this._open && e.key === 'Escape') {
        this.close();
      }
    });
  }

  isOpen() {
    return this._open;
  }

  open() {
    this._open = true;
    this._resetArmed = false;
    this.resetBtn.textContent = '저장 데이터 초기화';
    this.resetBtn.classList.remove('armed');
    this._setMessage('', '');
    this.renderSummary();
    this.modalEl.classList.add('open');
  }

  close() {
    this._open = false;
    this.modalEl.classList.remove('open');
  }

  _setMessage(text, kind) {
    this.msgEl.textContent = text;
    this.msgEl.className = `modal-msg ${kind}`;
  }

  renderSummary() {
    const d = this.saveManager.data;
    const stageText = STAGE_LABELS[d.progressStage] || `Stage ${d.progressStage}`;
    const keyText = d.bettingMilestone >= 5 && d.twinsKey ? `[${d.twinsKey}]` : '미획득';
    const speedLabel = d.aiSpeedBonus > 0 ? `+${d.aiSpeedBonus} (딜레이 ${Math.max(0, 40 - d.aiSpeedBonus)}ms)` : '기본';

    this.summaryEl.innerHTML = `
      <div class="stat-row"><span>진행 단계</span><strong>${stageText}</strong></div>
      <div class="stat-row"><span>배팅 보유 점수</span><strong>${d.bettingScore.toLocaleString()} 점</strong></div>
      <div class="stat-row"><span>배팅 최고 기록</span><strong>${d.highScore.toLocaleString()} 점</strong></div>
      <div class="stat-row"><span>총 배팅 게임</span><strong>${d.totalBettingGames.toLocaleString()} 회</strong></div>
      <div class="stat-row"><span>AI 가속 보너스</span><strong>${speedLabel}</strong></div>
      <div class="stat-row"><span>쌍둥이의 열쇠</span><strong class="gold">${keyText}</strong></div>
    `;
  }
}

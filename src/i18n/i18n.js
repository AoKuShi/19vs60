export const SUPPORTED_LANGS = ['ko', 'ja', 'en'];

export function detectBrowserLanguage() {
  const candidates = [];
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
  }
  for (const raw of candidates) {
    const lower = String(raw || '').toLowerCase();
    if (lower.startsWith('ko')) return 'ko';
    if (lower.startsWith('ja')) return 'ja';
    if (lower.startsWith('en')) return 'en';
  }
  return 'en';
}

export const TRANSLATIONS = {
  ko: {
    langName: '한국어',
    topbar: {
      rules: '📖 게임룰',
      rulesCleared: '📖 룰북',
      bettingOn: '🎲 배팅 ON',
      bettingOff: '🎲 배팅 OFF',
      speedAuto: '⚡ 자동 속도',
      speedMax: '⚡ 최대 속도',
      soundOn: '🔊 소리',
      soundOff: '🔇 음소거',
      soundLocked: '🔇 음소거(최대속도 고정)',
      soundVolumeAria: '음량 조절',
      terminal: '📟 터미널',
      save: '💾 저장/설정',
      fullscreen: '⛶ 전체화면',
      windowed: '⛶ 창모드',
      langAria: '언어 선택',
    },
    modal: {
      title: '데이터 관리 & 설정',
      close: '닫기',
      stage: '진행 단계',
      bettingScore: '배팅 보유 점수',
      highScore: '배팅 최고 기록',
      totalGames: '총 배팅 게임',
      aiSpeedBonus: 'AI 가속 보너스',
      twinsKey: '쌍둥이의 열쇠',
      rulebookStatus: '룰북 해금',
      rulebookCleared: '완성됨 (12/12)',
      rulebookUncleared: '미완성 (퀴즈 필요)',
      pointsUnit: '{n} 점',
      gamesUnit: '{n} 회',
      unacquired: '미획득',
      speedDefault: '기본',
      speedBonus: '+{bonus} (딜레이 {delay}ms)',
      exportBtn: '⬇ 세이브 다운로드',
      importBtn: '⬆ 세이브 불러오기',
      returnMainBtn: '🏠 메인 화면으로 복귀',
      resetBtn: '저장 데이터 초기화',
      resetConfirmBtn: '정말 초기화할까요? (한 번 더 클릭)',
      exportOk: '세이브 파일(.json)을 다운로드했습니다.',
      importOk: '세이브 데이터를 성공적으로 불러왔습니다!',
      importErr: '세이브 파일을 불러오지 못했습니다.',
      importInvalidJson: '올바른 JSON 세이브 파일이 아닙니다.',
      importInvalidSchema: '19vs60 세이브 데이터 형식이 아닙니다.',
      resetOk: '모든 게임 데이터가 초기 상태로 리셋되었습니다.',
      shortcutsTitle: '키보드 단축키',
      shortcutLine1: '<code>1</code>: 4면(또는 활성 주사위) &nbsp; <code>2/3/4/5/6</code>: 8/12/20/6/99면',
      shortcutLine2: '<code>Q</code>: - / 좌측 버튼 &nbsp; <code>W</code>: + / 진행 &nbsp; <code>E</code>: 되돌리기',
      shortcutLine3: '<code>A</code>: 좌하단 &nbsp; <code>S</code>: 메뉴(룰북) &nbsp; <code>O</code>: 소리',
      shortcutLine4: '<code>7/8/9/0</code>: 배율·전체화면 &nbsp; <code>I/P</code>: 배팅모드·AI속도(해금 후)',
      stages: [
        'Stage 0 (Lv.1 도전 중)',
        'Stage 1 (Lv.2 도전 중)',
        'Stage 2 (Lv.3 도전 중)',
        'Stage 3 (Lv.4 도전 중)',
        'Stage 4 (Lv.4 클리어 · 히든 해금)',
        'Stage 5 (THE TWINS 격파 · 배팅모드 해금)',
      ],
    },
    terminal: {
      close: '터미널 닫기',
      welcomeEqual: '...주사위는 언제나 평등합니다.',
      welcomeEqualTrue: '...주사위는 언제나 평등합니다. ..진짜로.',
      keyBetting: 'i - AI 배팅모드 On/Off (메인화면)',
      keySpeed: 'p - 속도 전환: 자동 속도 / 최대 속도(음소거 고정)',
      hintMenuRulebook: '상단 [게임룰] 버튼 또는 메뉴(≡)에서 룰북을 확인하세요.',
      twinsKeyLine: '열쇠 : [{key}] - AI모드 메인화면에서 사용',
      keyGuide1: 'KEY: 1(4/활성주사위) 2(8) 3(12) 4(20) 5(6) 6(99)',
      keyGuide2: '     q(-) w(+) a(설정) s(메뉴) e(되돌리기) o(소리)',
      unlockTitle: "축하합니다! 'AI 배팅모드'가 해금되었습니다!",
      unlockSub: 'THE TWINS를 격파하여 AI 배팅모드와 AI 속도 조절 기능이 열렸습니다.',
      unlockDescHeader: '<AI 배팅모드 설명>',
      unlockDesc1: '1. 메인화면에서 [🎲 배팅 ON/OFF] 버튼(또는 i키)을 켜고 진입하면 AI 대결이 시작됩니다.',
      unlockDesc2: '2. 첫 라운드는 필수 배팅이며, 해당 게임에서는 첫 배팅의 10배까지 배팅할 수 있습니다(2라운드부터 PASS 가능).',
      unlockDesc3: '3. 일찍 배팅할수록 추가 배당이 커지며(최대 2배), ↓*2 라운드는 추가 점수가 2배가 됩니다.',
      unlockDesc4: '4. 100점에서 시작해 10배 마일스톤(1천~1천만 점) 달성마다 AI 최고 속도 및 특별 보상이 해금됩니다.',
      unlockKeysHeader: '<추가된 단축키 & 기능>',
      unlockKeyI: 'i - AI 배팅모드 On/Off (메인화면에서만 사용 가능)',
      unlockKeyP: 'p - 속도 전환: 실시간 자동 속도 / 최대 속도(음소거 고정)',
      unlockFooter: '상단 툴바 또는 키보드로 바로 사용할 수 있습니다.',
      twinsQuoteFriend: '|R| "우린 친구야. 그렇지?" |B|',
      twinsQuoteThanks: '|R| "놀아줘서 고마워." |B|',
      betIntroTitle: '<AI 배팅모드 규칙>',
      betIntro1: '1. 승리 예측 성공 시, 배팅 점수에 비례해 추가 점수를 얻습니다.',
      betIntro2: '   실패 시 배팅 점수에 비례해 차감됩니다.',
      betIntro3: '2. 일찍 배팅할수록 추가 점수가 커집니다. (최대 2배)',
      betIntro4: "3. '↓*2' 라운드는 얻는 추가 점수가 두 배가 됩니다.",
      betIntro5: '4. 첫 라운드는 필수 배팅이며, 해당 게임 총 배팅 한도는 첫 배팅의 10배입니다.',
      betIntro6: '5. 게임 종료 시 보유 점수가 100 미만이면 100점으로 초기화됩니다.',
      betIntroMilestone: '- 시작점수(100점)에서 10배 달성마다 보상이 주어집니다.',
      betScoreStart: '점수 : 100 (시작점수)',
      betScoreVal: '점수 : {score}',
      betHighScore: '최고 기록 : {score} 점',
      betTotalGames: "총 '{count}' 회 게임을 진행했습니다.",
      betStartHint: '초록 화살표(→)를 눌러 배팅을 시작하세요.',
      betOwned: '보유 점수 : {score}',
      betCapStatus: '배팅 가능 : {max} (게임 한도 {spent} / {cap})',
      betFirstRuleHint: '첫 라운드 필수 배팅 · 넘기기 불가 (이 게임 총 한도: 첫 배팅 × 10)',
      betFirstCapPreview: '이 게임 총 배팅 한도 : {cap} (남은 라운드 최대 +{remain})',
      betFirstCapAllInPreview: '이 게임 총 한도 : {cap} (잔여 보유 0 → 이후 계속 넘기기)',
      betGameInfo: '게임 유형 : 유한 {target}00점 | Round {round}',
      betZeroAutoPass: '보유 점수가 0이므로 계속 넘기기로 자동 진행합니다...',
      betCapZeroAutoPass: '게임 배팅 한도(첫 배팅 × 10)를 모두 사용해 계속 넘기기로 자동 진행합니다...',
      betManualAutoPass: '계속 넘기기 활성화 중 — 이번 라운드를 자동 패스합니다...',
      betBecameZeroAutoPass: '배팅 가능액이 0이 되어 남은 라운드는 계속 넘기기로 자동 진행됩니다.',
      betAutoPassBtn: '⏭ 계속 넘기기',
      betAutoPassActiveZero: '⏭ 계속 넘기기 활성 (배팅 가능액 0 · 자동 진행)',
      betAutoPassActiveCancel: '⏭ 계속 넘기기 활성 중 (클릭하여 해제)',
      betAutoPassCancelled: '계속 넘기기 해제됨 — 다음 라운드부터 선택 가능',
      betChipMax: 'MAX',
      betNextRoundBtn: '다음 라운드 진행 ▶',
      betRedBtn: 'RED (R)',
      betBlueBtn: 'BLUE (B)',
      betPassBtn: '넘기기 (P)',
      betInputPlaceholder: '배팅 점수',
      betSubmitDefault: '배팅 확정',
      betSubmitPass: '패스하고 진행',
      betSubmitSide: '{side} 배팅 확정',
      betRoundPicked: 'Round{round} : {pick}-{amount} (잔여 {remain})',
      betRoundPass: 'Round{round} : PASS',
      betInProgress: '게임 진행 중...',
      betErrRange: '1 ~ {max} 사이의 점수를 입력하세요.',
      betErrFirstRequired: '첫 라운드에서는 넘기기할 수 없습니다. RED 또는 BLUE에 1점 이상 배팅하세요.',
      betErrZeroCap: '남은 배팅 가능 금액이 0입니다.',
      betResultSuccess: '<성공>',
      betResultFail: '<실패>',
      betResultNone: '(없음)',
      betResultTotal: '합계 : +{gain}',
      betResultScore: '점수 : {before} + {gain} = {after}',
      betResultReset100: '점수가 100 미만이어서 100점으로 초기화되었습니다.',
      betResultNewHigh: '최고 기록이 갱신되었습니다!',
      betPlayAgainQ: '게임을 다시 진행하시겠습니까?',
      betPlayAgainY: '다시 진행 (Y)',
      betPlayAgainN: '대기 화면 (N)',
      roundWinSuffix: ' <{winner}> 승리.',
      milestone1: '축하합니다! 1,000 점을 넘겨 AI의 속도가 증가했습니다.',
      milestone2: '축하합니다! 10,000 점을 넘겨 AI의 속도가 더욱 증가했습니다.',
      milestone3: '축하합니다! 100,000 점을 넘겨 AI의 속도가 더더욱 증가했습니다.',
      milestone4: '축하합니다! 1,000,000 점을 넘겨 AI의 속도가 최대치가 되었습니다.',
      milestone5a: '축하합니다! 10,000,000 점을 넘겨 쌍둥이에게서 열쇠를 받았습니다.',
      milestone5b: 'AI배팅모드에서 얻을 수 있는 모든 보상을 획득했습니다. 열쇠는 메인화면에서 사용하실 수 있습니다.',
      milestone5c: '열쇠 : [{key}]',
    },
    rulebook: {
      quizTitle: '룰북 퀴즈 — 규칙 영역 찾기',
      completedTitle: '완성된 19vs60 룰북',
      legend: '기호: 검은 ▶ = 가산점수 · 테두리 ▷ = 내 점수 · ●♠ = 드리블 수치',
      progress: '진행도 {current} / {total}',
      instruction: '아래 규칙에 해당하는 영역을 왼쪽 룰북에서 박스 단위로 선택하세요.',
      giveUpBtn: '포기하고 닫기',
      giveUpHint: '포기하면 퀴즈 진행도가 초기화되어 처음부터 다시 시작합니다.',
      wrongFeedback: '해당 규칙의 영역이 아닙니다. 룰북의 기호를 보고 다시 선택해보세요!',
      alreadySolved: '이미 정답을 맞춘 영역입니다. 남은 영역 중에서 찾아보세요!',
      correctFeedback: '정답입니다! 다음 규칙으로 넘어갑니다.',
      clearedBanner: '모든 룰북 퀴즈를 클리어했습니다! 이제 완성된 룰북이 세이브에 영구 기록됩니다.',
      completedHint: '아래 규칙 텍스트를 클릭하면 룰북의 해당 영역이 강조 표시됩니다. (룰북 영역 클릭도 가능)',
      extraTitle: '룰북 외 핵심 규칙 (승리 · 교대 · ×2)',
      extraRules: [
        '라운드 승리 & 교대: 드리블(Q)을 19 또는 60에 맞추면 해당 진영이 가산점수(▶)를 획득하고 진영을 교대합니다.',
        '최종 승리: 목표 점수(300 / 600 / 900 또는 무한 모드) 달성 시 최종 승리합니다.',
        '라운드 종료 ×2: 라운드 보상 대신 +9점만 받고, 다음 라운드 가산점수 ×2를 적용합니다.',
      ],
      items: {
        start_d4: {
          tag: '빨간 점선 △4',
          text: '매 턴 4면 주사위(△4)에서 시작합니다.',
        },
        op_turn: {
          tag: '→ +OR- → 파란 점선 ⇄',
          text: '나온 눈을 드리블 수치(●♠)에 더하거나(+) 빼고(-) 턴을 종료합니다.',
        },
        reroll: {
          tag: '← △²',
          text: '연산하지 않고 같은 주사위를 1회 더 굴릴 수 있습니다. (4·8·12면체)',
        },
        reroll_diff: {
          tag: '1△ > 2△ → 1△ - 2△',
          text: '재굴림 시 첫 눈이 둘째 눈보다 크면 (첫 눈 - 둘째 눈)으로 확정 후 + 또는 - 합니다.',
        },
        reroll_upgrade: {
          tag: '1△ ≤ 2△ → ◇8 ⬠12',
          text: '재굴림 시 첫 눈이 둘째 눈 이하이면 다음 단계 주사위로 승급합니다. (△4 → ◇8 → ⬠12 → ⬡20)',
        },
        d20_rule: {
          tag: '⬡20 ▶×2',
          text: '20면 주사위는 1회만 굴리며, 눈이 20이면 누적 가산점수(▶)가 2배가 됩니다.',
        },
        board_range: {
          tag: '10 ≤ ●♠ ≤ 69',
          text: '드리블 수치(●♠)의 유효 범위는 10부터 69까지입니다.',
        },
        bc_rule: {
          tag: '<10, >69 → BC → ⬡20',
          text: '범위를 벗어나는 방향은 BC로 전환되며, 선택 시 20면 주사위로 강제 이동합니다.',
        },
        bonus_event: {
          tag: '⬠⬡0 · ●♠40 · BC → ▶+10 & ▷+3',
          text: '12·20면체에서 끝자리 0(10/20), 드리블 40 도달, BC 발동 시 가산점수 +10과 내 점수 +3을 동시 획득합니다.',
        },
        no_repeat: {
          tag: '↻ · ⬡ · BC 반복 불가(×)',
          text: '되돌리기 연속 불가(직전 1회만), 20면체 2회 굴림·되돌리기 불가, BC 중첩·직후 되돌리기 불가.',
        },
        undo_rule: {
          tag: '초록 테두리 ↻ (▷3 → ↻)',
          text: '점수 칸 테두리가 초록색일 때 직전 굴림을 취소하고 재굴림할 수 있으며, 1회당 내 점수 -3을 소모합니다.',
        },
        undo_x0: {
          tag: '▷ X0 ×→ ↻',
          text: '내 점수의 1의 자리가 0(X0)이면 되돌리기를 사용할 수 없습니다. (음수 방지)',
        },
      },
    },
  },

  ja: {
    langName: '日本語',
    topbar: {
      rules: '📖 ルール',
      rulesCleared: '📖 ルールブック',
      bettingOn: '🎲 ベット ON',
      bettingOff: '🎲 ベット OFF',
      speedAuto: '⚡ 自動速度',
      speedMax: '⚡ 最大速度',
      soundOn: '🔊 音声',
      soundOff: '🔇 ミュート',
      soundLocked: '🔇 ミュート(最大速度固定)',
      soundVolumeAria: '音量調節',
      terminal: '📟 ターミナル',
      save: '💾 保存/設定',
      fullscreen: '⛶ 全画面',
      windowed: '⛶ ウィンドウ',
      langAria: '言語選択',
    },
    modal: {
      title: 'データ管理 & 設定',
      close: '閉じる',
      stage: '進行ステージ',
      bettingScore: 'ベット所持ポイント',
      highScore: 'ベット最高記録',
      totalGames: '総ベット試合数',
      aiSpeedBonus: 'AI加速ボーナス',
      twinsKey: '双子の鍵',
      rulebookStatus: 'ルールブック解放',
      rulebookCleared: '完成済み (12/12)',
      rulebookUncleared: '未完成 (クイズ未クリア)',
      pointsUnit: '{n} pt',
      gamesUnit: '{n} 回',
      unacquired: '未獲得',
      speedDefault: '基本',
      speedBonus: '+{bonus} (遅延 {delay}ms)',
      exportBtn: '⬇ セーブ出力',
      importBtn: '⬆ セーブ読込',
      returnMainBtn: '🏠 メイン画面へ戻る',
      resetBtn: 'セーブデータ初期化',
      resetConfirmBtn: '本当に初期化しますか？(もう一度クリック)',
      exportOk: 'セーブファイル(.json)をダウンロードしました。',
      importOk: 'セーブデータを読み込みました！',
      importErr: 'セーブファイルを読み込めませんでした。',
      importInvalidJson: '正しいJSONセーブファイルではありません。',
      importInvalidSchema: '19vs60のセーブデータ形式ではありません。',
      resetOk: 'すべてのゲームデータを初期化しました。',
      shortcutsTitle: 'キーボードショートカット',
      shortcutLine1: '<code>1</code>: 4面(または有効ダイス) &nbsp; <code>2/3/4/5/6</code>: 8/12/20/6/99面',
      shortcutLine2: '<code>Q</code>: - / 左ボタン &nbsp; <code>W</code>: + / 進行 &nbsp; <code>E</code>: やり直し',
      shortcutLine3: '<code>A</code>: 左下 &nbsp; <code>S</code>: メニュー(ルール) &nbsp; <code>O</code>: 音声',
      shortcutLine4: '<code>7/8/9/0</code>: 倍率・全画面 &nbsp; <code>I/P</code>: ベット・AI速度(解放後)',
      stages: [
        'Stage 0 (Lv.1 挑戦中)',
        'Stage 1 (Lv.2 挑戦中)',
        'Stage 2 (Lv.3 挑戦中)',
        'Stage 3 (Lv.4 挑戦中)',
        'Stage 4 (Lv.4 クリア・隠し解放)',
        'Stage 5 (THE TWINS撃破・ベット解放)',
      ],
    },
    terminal: {
      close: 'ターミナルを閉じる',
      welcomeEqual: '...ダイスはいつでも平等です。',
      welcomeEqualTrue: '...ダイスはいつでも平等です。..本当に。',
      keyBetting: 'i - AIベットモード On/Off (メイン画面)',
      keySpeed: 'p - 速度切替: 自動速度 / 最大速度(ミュート固定)',
      hintMenuRulebook: '上部の [ルール] ボタンまたはメニュー(≡)からルールブックを確認できます。',
      twinsKeyLine: '鍵 : [{key}] - AIモードのメイン画面で使用',
      keyGuide1: 'KEY: 1(4/有効ダイス) 2(8) 3(12) 4(20) 5(6) 6(99)',
      keyGuide2: '     q(-) w(+) a(設定) s(メニュー) e(やり直し) o(音声)',
      unlockTitle: 'おめでとうございます！『AIベットモード』が解放されました！',
      unlockSub: 'THE TWINSを撃破し、AIベットモードとAI速度調節機能が解放されました。',
      unlockDescHeader: '<AIベットモード説明>',
      unlockDesc1: '1. メイン画面で [🎲 ベット ON/OFF]（または i キー）をONにして開始するとAI同士が対戦します。',
      unlockDesc2: '2. 第1ラウンドはベット必須で、その試合では初回ベット額の10倍までベット可能です（第2ラウンド以降PASS可）。',
      unlockDesc3: '3. 早いラウンドで賭けるほど配当倍率が上がり（最大2倍）、↓*2ラウンドは追加配当が2倍になります。',
      unlockDesc4: '4. 100ptから10倍ごと（1,000〜1,000万pt）のマイルストーンでAI最高速度と特別報酬が解放されます。',
      unlockKeysHeader: '<追加された機能・キー>',
      unlockKeyI: 'i - AIベットモード On/Off (メイン画面のみ)',
      unlockKeyP: 'p - 速度切替: リアルタイム自動速度 / 最大速度(ミュート固定)',
      unlockFooter: '上部ツールバーまたはキーボードから利用できます。',
      twinsQuoteFriend: '|R| 「僕たちは友達だよね？」 |B|',
      twinsQuoteThanks: '|R| 「遊んでくれてありがとう。」 |B|',
      betIntroTitle: '<AIベットモード ルール>',
      betIntro1: '1. 勝利予想に成功すると、賭け点に応じて追加ポイントを獲得します。',
      betIntro2: '   失敗すると賭け点に応じて減点されます。',
      betIntro3: '2. 早く賭けるほど追加ポイントが大きくなります。（最大2倍）',
      betIntro4: "3. '↓*2' ラウンドでは獲得する追加ポイントが2倍になります。",
      betIntro5: '4. 第1ラウンドはベット必須、1試合の総ベット上限は初回ベット額の10倍です。',
      betIntro6: '5. 試合終了時に所持ポイントが100未満の場合のみ100ptにリセットされます。',
      betIntroMilestone: '- 開始点(100)から10倍達成ごとに報酬が解放されます。',
      betScoreStart: 'ポイント : 100 (初期値)',
      betScoreVal: 'ポイント : {score}',
      betHighScore: '最高記録 : {score} pt',
      betTotalGames: "計 '{count}' 回の試合をプレイしました。",
      betStartHint: '緑の矢印(→)を押してベットを開始してください。',
      betOwned: '所持ポイント : {score}',
      betCapStatus: 'ベット可能 : {max} (試合上限 {spent} / {cap})',
      betFirstRuleHint: '第1ラウンドはベット必須・パス不可（試合上限：初回ベット × 10）',
      betFirstCapPreview: 'この試合の総ベット上限 : {cap} (残りラウンド最大 +{remain})',
      betFirstCapAllInPreview: 'この試合の総上限 : {cap} (所持残高 0 → 以降自動連続パス)',
      betGameInfo: 'ゲーム種別 : 有限 {target}00点 | Round {round}',
      betZeroAutoPass: '所持ポイントが0のため、連続パスで自動進行します...',
      betCapZeroAutoPass: '試合のベット上限(初回×10)に達したため、連続パスで自動進行します...',
      betManualAutoPass: '連続パス有効中 — このラウンドを自動パスします...',
      betBecameZeroAutoPass: 'ベット可能額が0になったため、残りラウンドは自動で連続パスされます。',
      betAutoPassBtn: '⏭ 連続パス',
      betAutoPassActiveZero: '⏭ 連続パス有効 (ベット可能額 0・自動進行)',
      betAutoPassActiveCancel: '⏭ 連続パス有効中 (クリックで解除)',
      betAutoPassCancelled: '連続パス解除 — 次ラウンドから選択可能',
      betChipMax: 'MAX',
      betNextRoundBtn: '次のラウンドへ ▶',
      betRedBtn: 'RED (R)',
      betBlueBtn: 'BLUE (B)',
      betPassBtn: 'パス (P)',
      betInputPlaceholder: 'ベット額',
      betSubmitDefault: 'ベット確定',
      betSubmitPass: 'パスして進行',
      betSubmitSide: '{side} ベット確定',
      betRoundPicked: 'Round{round} : {pick}-{amount} (残高 {remain})',
      betRoundPass: 'Round{round} : PASS',
      betInProgress: '試合進行中...',
      betErrRange: '1 ~ {max} の範囲で入力してください。',
      betErrFirstRequired: '第1ラウンドではパスできません。REDまたはBLUEに1以上ベットしてください。',
      betErrZeroCap: '残りのベット可能額が0です。',
      betResultSuccess: '<的中>',
      betResultFail: '<不的中>',
      betResultNone: '(なし)',
      betResultTotal: '合計 : +{gain}',
      betResultScore: 'ポイント : {before} + {gain} = {after}',
      betResultReset100: '100未満になったため、100ポイントにリセットされました。',
      betResultNewHigh: '最高記録を更新しました！',
      betPlayAgainQ: 'もう一度プレイしますか？',
      betPlayAgainY: '続ける (Y)',
      betPlayAgainN: '待機画面 (N)',
      roundWinSuffix: ' <{winner}> 勝利。',
      milestone1: 'おめでとうございます！1,000pt突破でAIの速度が上昇しました。',
      milestone2: 'おめでとうございます！10,000pt突破でAIの速度がさらに上昇しました。',
      milestone3: 'おめでとうございます！100,000pt突破でAIの速度が一層上昇しました。',
      milestone4: 'おめでとうございます！1,000,000pt突破でAIの速度が最大になりました。',
      milestone5a: 'おめでとうございます！10,000,000pt突破で双子から鍵を受け取りました。',
      milestone5b: 'AIベットモードの全報酬を獲得しました。鍵はメイン画面で使用できます。',
      milestone5c: '鍵 : [{key}]',
    },
    rulebook: {
      quizTitle: 'ルールブッククイズ — 該当エリアを探そう',
      completedTitle: '完成版 19vs60 ルールブック',
      legend: '記号: 黒 ▶ = 加算スコア · 枠 ▷ = 自分のスコア · ●♠ = ドリブル値',
      progress: '進行度 {current} / {total}',
      instruction: '下のルールに該当するボックス領域をルールブックから選択してください。',
      giveUpBtn: 'あきらめて閉じる',
      giveUpHint: '途中でやめると進行度がリセットされ、最初からやり直しになります。',
      wrongFeedback: 'その領域ではありません。ピクトグラムの記号をよく見て選び直してください！',
      alreadySolved: 'すでに正解済みの領域です。残りの領域から探してください！',
      correctFeedback: '正解！次のルールへ進みます。',
      clearedBanner: '全問正解！完成版ルールブックがセーブデータに永久記録されました。',
      completedHint: '下のルール文をクリックすると、対応するルールブック領域がハイライトされます。（領域クリックも可）',
      extraTitle: 'ルールブック外の基本ルール（勝利・交代・×2）',
      extraRules: [
        'ラウンド勝利＆交代：ドリブル値(Q)を19または60に合わせると、その陣営が加算スコア(▶)を獲得し陣営を交代します。',
        '最終勝利：目標スコア（300 / 600 / 900 または無限モード）到達で勝利します。',
        'ラウンド終了 ×2：報酬の代わりに+9点のみ受け取り、次ラウンドの加算スコアを×2にします。',
      ],
      items: {
        start_d4: {
          tag: '赤点線 △4',
          text: '毎ターン4面ダイス(△4)から開始します。',
        },
        op_turn: {
          tag: '→ +OR- → 青点線 ⇄',
          text: '出た目をドリブル値(●♠)に加算(+)または減算(-)してターンを終了します。',
        },
        reroll: {
          tag: '← △²',
          text: '計算せず同じダイスをもう1回だけ振り直せます。（4・8・12面ダイス）',
        },
        reroll_diff: {
          tag: '1△ > 2△ → 1△ - 2△',
          text: '振り直しで1回目＞2回目の場合、(1回目 − 2回目)で確定し + または - します。',
        },
        reroll_upgrade: {
          tag: '1△ ≤ 2△ → ◇8 ⬠12',
          text: '振り直しで1回目≦2回目の場合、次のダイスへ昇格します。（△4 → ◇8 → ⬠12 → ⬡20）',
        },
        d20_rule: {
          tag: '⬡20 ▶×2',
          text: '20面ダイスは1回のみ振り、「20」が出ると加算スコア(▶)が2倍になります。',
        },
        board_range: {
          tag: '10 ≤ ●♠ ≤ 69',
          text: 'ドリブル値(●♠)の有効範囲は 10〜69 です。',
        },
        bc_rule: {
          tag: '<10, >69 → BC → ⬡20',
          text: '範囲外になる方向は BC に切り替わり、選択すると強制的に20面ダイスへ移行します。',
        },
        bonus_event: {
          tag: '⬠⬡0・●♠40・BC → ▶+10 & ▷+3',
          text: '12/20面ダイスで末尾0(10/20)、ドリブル値40到達、BC発動時に加算スコア+10と自分のスコア+3を同時獲得します。',
        },
        no_repeat: {
          tag: '↻・⬡・BC 繰り返し不可(×)',
          text: 'やり直し連続不可（直前1回のみ）、20面ダイス2回振り＆やり直し不可、BC重複＆直後やり直し不可。',
        },
        undo_rule: {
          tag: '緑枠 ↻ (▷3 → ↻)',
          text: 'スコア枠が緑色のとき直前のロールを取り消して振り直せます。（1回につき自分のスコア -3）',
        },
        undo_x0: {
          tag: '▷ X0 ×→ ↻',
          text: '自分のスコアの1の位が 0(X0) のときはやり直し不可です。（マイナス防止）',
        },
      },
    },
  },

  en: {
    langName: 'English',
    topbar: {
      rules: '📖 Rules',
      rulesCleared: '📖 Rulebook',
      bettingOn: '🎲 Bet ON',
      bettingOff: '🎲 Bet OFF',
      speedAuto: '⚡ Auto Speed',
      speedMax: '⚡ Max Speed',
      soundOn: '🔊 Sound',
      soundOff: '🔇 Muted',
      soundLocked: '🔇 Muted (Max Speed)',
      soundVolumeAria: 'Volume Control',
      terminal: '📟 Terminal',
      save: '💾 Save/Settings',
      fullscreen: '⛶ Fullscreen',
      windowed: '⛶ Windowed',
      langAria: 'Select Language',
    },
    modal: {
      title: 'Save Data & Settings',
      close: 'Close',
      stage: 'Progress Stage',
      bettingScore: 'Betting Points',
      highScore: 'Betting High Score',
      totalGames: 'Total Betting Games',
      aiSpeedBonus: 'AI Speed Bonus',
      twinsKey: 'Twins Key',
      rulebookStatus: 'Rulebook Status',
      rulebookCleared: 'Completed (12/12)',
      rulebookUncleared: 'Incomplete (Quiz Required)',
      pointsUnit: '{n} pts',
      gamesUnit: '{n} games',
      unacquired: 'Locked',
      speedDefault: 'Default',
      speedBonus: '+{bonus} ({delay}ms delay)',
      exportBtn: '⬇ Export Save',
      importBtn: '⬆ Import Save',
      returnMainBtn: '🏠 Return to Title',
      resetBtn: 'Reset Save Data',
      resetConfirmBtn: 'Confirm Reset? (Click Again)',
      exportOk: 'Downloaded save file (.json).',
      importOk: 'Save data imported successfully!',
      importErr: 'Failed to import save file.',
      importInvalidJson: 'Invalid JSON save file.',
      importInvalidSchema: 'Not a valid 19vs60 save file.',
      resetOk: 'All saved game data has been reset.',
      shortcutsTitle: 'Keyboard Shortcuts',
      shortcutLine1: '<code>1</code>: d4 (or active die) &nbsp; <code>2/3/4/5/6</code>: d8/d12/d20/d6/d99',
      shortcutLine2: '<code>Q</code>: - / Left &nbsp; <code>W</code>: + / Next &nbsp; <code>E</code>: Undo',
      shortcutLine3: '<code>A</code>: Bottom-Left &nbsp; <code>S</code>: Menu &nbsp; <code>O</code>: Sound',
      shortcutLine4: '<code>7/8/9/0</code>: Scale & Fullscreen &nbsp; <code>I/P</code>: Bet & Speed (Unlocked)',
      stages: [
        'Stage 0 (Challenging Lv.1)',
        'Stage 1 (Challenging Lv.2)',
        'Stage 2 (Challenging Lv.3)',
        'Stage 3 (Challenging Lv.4)',
        'Stage 4 (Lv.4 Clear · Hidden Unlocked)',
        'Stage 5 (THE TWINS Clear · Betting Unlocked)',
      ],
    },
    terminal: {
      close: 'Close Terminal',
      welcomeEqual: '...The dice are always fair.',
      welcomeEqualTrue: '...The dice are always fair. ..Really.',
      keyBetting: 'i - Toggle AI Betting Mode (Title Screen)',
      keySpeed: 'p - Speed Mode: Auto Speed / Max Speed (Muted)',
      hintMenuRulebook: 'Check [Rules] above or Menu (≡) to explore the rulebook.',
      twinsKeyLine: 'Key : [{key}] - Enter on AI Title Screen',
      keyGuide1: 'KEY: 1(d4/Active) 2(d8) 3(d12) 4(d20) 5(d6) 6(d99)',
      keyGuide2: '     q(-) w(+) a(Opt) s(Menu) e(Undo) o(Sound)',
      unlockTitle: "Congratulations! 'AI Betting Mode' is now unlocked!",
      unlockSub: 'By defeating THE TWINS, AI Betting Mode and AI Speed Control have been unlocked.',
      unlockDescHeader: '<AI Betting Mode Guide>',
      unlockDesc1: '1. Enable [🎲 Bet ON/OFF] (or press i) on the title screen to start an AI vs AI match.',
      unlockDesc2: '2. Round 1 requires a bet; total betting in that match is capped at 10x your Round 1 bet (PASS unlocks from Round 2).',
      unlockDesc3: '3. Earlier bets earn higher bonus payouts (up to 2x), and ↓*2 rounds double the bonus.',
      unlockDesc4: '4. Reach 10x milestones from 100 pts (1K to 10M) to unlock max AI speed and a secret reward.',
      unlockKeysHeader: '<Unlocked Controls>',
      unlockKeyI: 'i - Toggle AI Betting Mode (Title Screen only)',
      unlockKeyP: 'p - Toggle Speed: Real-time Auto Speed / Max Speed (Sound Locked Off)',
      unlockFooter: 'Available now via the top toolbar or keyboard shortcuts.',
      twinsQuoteFriend: '|R| "We are friends, right?" |B|',
      twinsQuoteThanks: '|R| "Thanks for playing with us." |B|',
      betIntroTitle: '<AI Betting Rules>',
      betIntro1: '1. Correct winner predictions award bonus points proportional to your bet.',
      betIntro2: '   Wrong predictions deduct points proportional to your bet.',
      betIntro3: '2. Betting earlier yields larger bonuses (up to 2x).',
      betIntro4: "3. '↓*2' rounds double the bonus points earned.",
      betIntro5: '4. Round 1 requires a bet; your total bet cap for the match is 10x your Round 1 bet.',
      betIntro6: '5. Points below 100 are reset to 100 only after the match ends (never mid-match).',
      betIntroMilestone: '- Rewards unlock at every 10x milestone from 100 pts.',
      betScoreStart: 'Points : 100 (Start)',
      betScoreVal: 'Points : {score}',
      betHighScore: 'High Score : {score} pts',
      betTotalGames: "Played '{count}' betting games in total.",
      betStartHint: 'Press the green arrow (→) to start betting.',
      betOwned: 'Available Points : {score}',
      betCapStatus: 'Bettable : {max} (Match Cap {spent} / {cap})',
      betFirstRuleHint: 'Round 1 bet required · No PASS (Match cap: Round 1 bet × 10)',
      betFirstCapPreview: 'Match Bet Cap : {cap} (Remaining rounds max +{remain})',
      betFirstCapAllInPreview: 'Match Bet Cap : {cap} (0 pts left → Auto-Pass rest)',
      betGameInfo: 'Match Type : Finite {target}00 pts | Round {round}',
      betZeroAutoPass: 'Points are 0 — continuing with Auto-Pass...',
      betCapZeroAutoPass: 'Match bet cap (10× Round 1) reached — continuing with Auto-Pass...',
      betManualAutoPass: 'Auto-Pass active — passing this round automatically...',
      betBecameZeroAutoPass: 'Bettable amount reached 0 — Auto-Pass activated for remaining rounds.',
      betAutoPassBtn: '⏭ Auto-Pass Rest',
      betAutoPassActiveZero: '⏭ Auto-Pass ON (0 Bettable · Auto)',
      betAutoPassActiveCancel: '⏭ Auto-Pass ON (Click to Cancel)',
      betAutoPassCancelled: 'Auto-Pass off — choices return next round',
      betChipMax: 'MAX',
      betNextRoundBtn: 'Next Round ▶',
      betRedBtn: 'RED (R)',
      betBlueBtn: 'BLUE (B)',
      betPassBtn: 'PASS (P)',
      betInputPlaceholder: 'Bet amount',
      betSubmitDefault: 'Confirm Bet',
      betSubmitPass: 'Pass & Continue',
      betSubmitSide: 'Bet on {side}',
      betRoundPicked: 'Round{round} : {pick}-{amount} (Left {remain})',
      betRoundPass: 'Round{round} : PASS',
      betInProgress: 'Match in progress...',
      betErrRange: 'Enter a number between 1 and {max}.',
      betErrFirstRequired: 'Cannot PASS on Round 1. Bet at least 1 on RED or BLUE.',
      betErrZeroCap: 'No bettable amount remaining in this match.',
      betResultSuccess: '<WON>',
      betResultFail: '<LOST>',
      betResultNone: '(None)',
      betResultTotal: 'Total : +{gain}',
      betResultScore: 'Points : {before} + {gain} = {after}',
      betResultReset100: 'Score dropped below 100 and was reset to 100.',
      betResultNewHigh: 'New High Score!',
      betPlayAgainQ: 'Play another betting match?',
      betPlayAgainY: 'Play Again (Y)',
      betPlayAgainN: 'Standby (N)',
      roundWinSuffix: ' <{winner}> WINS.',
      milestone1: 'Congrats! Past 1,000 pts — AI speed increased!',
      milestone2: 'Congrats! Past 10,000 pts — AI speed increased further!',
      milestone3: 'Congrats! Past 100,000 pts — AI speed increased even more!',
      milestone4: 'Congrats! Past 1,000,000 pts — AI speed reached MAXIMUM!',
      milestone5a: 'Congrats! Past 10,000,000 pts — You received the Key from THE TWINS!',
      milestone5b: 'All AI Betting Mode rewards unlocked! Use the key on the title screen.',
      milestone5c: 'Key : [{key}]',
    },
    rulebook: {
      quizTitle: 'Rulebook Quiz — Match Each Region',
      completedTitle: 'Complete 19vs60 Rulebook',
      legend: 'Symbols: Solid ▶ = Pot Bonus · Outline ▷ = Your Score · ●♠ = Dribble Value',
      progress: 'Progress {current} / {total}',
      instruction: 'Select the box area on the pictogram rulebook that matches the rule below.',
      giveUpBtn: 'Give Up & Close',
      giveUpHint: 'Giving up resets quiz progress — you will restart from the first rule.',
      wrongFeedback: 'Not that area. Check the pictogram symbols and try again!',
      alreadySolved: 'You already solved that area. Pick from the remaining boxes!',
      correctFeedback: 'Correct! Moving on to the next rule.',
      clearedBanner: 'Quiz Complete! Your completed rulebook is now permanently saved.',
      completedHint: 'Click any rule below to highlight its matching box on the rulebook (or click any box).',
      extraTitle: 'Core Rules Beyond the Pictogram (Win · Swap · ×2)',
      extraRules: [
        'Round Win & Swap: Landing Q exactly on 19 or 60 awards the pot bonus (▶) to that side, then sides swap.',
        'Match Victory: First to reach the target score (300 / 600 / 900, or Infinite Mode) wins.',
        'Round End ×2: Instead of taking the pot reward, take +9 pts and apply ×2 to the next round’s pot.',
      ],
      items: {
        start_d4: {
          tag: 'Red Dotted △4',
          text: 'Every turn starts by rolling the 4-sided die (△4).',
        },
        op_turn: {
          tag: '→ +OR- → Blue Dotted ⇄',
          text: 'Add (+) or subtract (-) the rolled value to/from the dribble value (●♠) to end your turn.',
        },
        reroll: {
          tag: '← △²',
          text: 'Instead of calculating, you may reroll the same die once (d4, d8, or d12).',
        },
        reroll_diff: {
          tag: '1△ > 2△ → 1△ - 2△',
          text: 'On reroll, if 1st roll > 2nd roll, lock in (1st − 2nd) and apply + or -.',
        },
        reroll_upgrade: {
          tag: '1△ ≤ 2△ → ◇8 ⬠12',
          text: 'On reroll, if 1st roll ≤ 2nd roll, upgrade to the next die (△4 → ◇8 → ⬠12 → ⬡20).',
        },
        d20_rule: {
          tag: '⬡20 ▶×2',
          text: 'The 20-sided die rolls only once; rolling 20 doubles the accumulated pot bonus (▶).',
        },
        board_range: {
          tag: '10 ≤ ●♠ ≤ 69',
          text: 'The valid range for the dribble value (●♠) is 10 through 69.',
        },
        bc_rule: {
          tag: '<10, >69 → BC → ⬡20',
          text: 'Any direction going out of range (<10 or >69) turns into BC, forcing a move to the d20.',
        },
        bonus_event: {
          tag: '⬠⬡0 · ●♠40 · BC → ▶+10 & ▷+3',
          text: 'Rolling 10/20 on d12/d20, landing on dribble 40, or triggering BC grants Pot +10 and Your Score +3.',
        },
        no_repeat: {
          tag: '↻ · ⬡ · BC No Repeat (×)',
          text: 'Cannot chain Undo (last 1 roll only), cannot reroll/undo d20, cannot chain BC or undo right after BC.',
        },
        undo_rule: {
          tag: 'Green Border ↻ (▷3 → ↻)',
          text: 'When your score box has a green border, click it to undo the last roll and reroll (costs -3 pts each).',
        },
        undo_x0: {
          tag: '▷ X0 ×→ ↻',
          text: 'Undo cannot be used when your score ends in 0 (X0), preventing negative scores.',
        },
      },
    },
  },
};

export class I18nManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.listeners = new Set();
    this.lang = this._resolveInitialLang();
    this._syncDocumentLang();
  }

  _resolveInitialLang() {
    const saved = this.saveManager.data.language;
    if (SUPPORTED_LANGS.includes(saved)) {
      return saved;
    }
    return detectBrowserLanguage();
  }

  _syncDocumentLang() {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = this.lang;
    }
  }

  getLang() {
    return this.lang;
  }

  setLang(lang, { persist = true } = {}) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    this.lang = lang;
    if (persist) {
      this.saveManager.data.language = lang;
      this.saveManager.save();
    }
    this._syncDocumentLang();
    for (const fn of this.listeners) {
      fn(this.lang);
    }
  }

  syncFromSave() {
    const next = this._resolveInitialLang();
    this.lang = next;
    this._syncDocumentLang();
    for (const fn of this.listeners) {
      fn(this.lang);
    }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  t(path, vars = null) {
    const parts = path.split('.');
    let cur = TRANSLATIONS[this.lang] || TRANSLATIONS.en;
    for (const part of parts) {
      cur = cur?.[part];
    }
    if (cur === undefined) {
      cur = TRANSLATIONS.en;
      for (const part of parts) {
        cur = cur?.[part];
      }
    }
    if (typeof cur === 'string' && vars) {
      return cur.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    }
    return cur;
  }
}

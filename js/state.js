// State management, SchaleDB helpers, search utilities, and presets
(function () {
  const STORAGE_KEY_CURRENT = 'ba_formation_current_v1';
  const STORAGE_KEY_SAVED = 'ba_formation_saved_v1';
  const STORAGE_KEY_STUDENTS = 'ba_schaledb_students_cache_v1';

  const SCHALE_IMG = {
    collection: (id) => `https://schaledb.com/images/student/collection/${id}.webp`,
    icon: (id) => `https://schaledb.com/images/student/icon/${id}.webp`,
    portrait: (id) => `https://schaledb.com/images/student/portrait/${id}.webp`,
    school: (school) => `https://schaledb.com/images/schoolicon/${school}.png`,
    raidLobby: (devName) => `https://schaledb.com/images/raid/Boss_Portrait_${devName}_Lobby.png`,
  };

  const ATTR_LABELS = {
    Explosion: '爆発',
    Pierce: '貫通',
    Mystic: '神秘',
    Sonic: '振動',
    Normal: 'ノーマル',
    LightArmor: '軽装備',
    HeavyArmor: '重装甲',
    Unarmed: '特殊装甲',
    ElasticArmor: '弾力装甲',
    CompositeArmor: '複合装甲',
  };

  const ATTR_COLORS = {
    Explosion: '#c8362b',
    Pierce: '#cf8a14',
    Mystic: '#2279c2',
    Sonic: '#8f47a3',
    Normal: '#64748b',
    LightArmor: '#c8362b',
    HeavyArmor: '#cf8a14',
    Unarmed: '#2279c2',
    ElasticArmor: '#8f47a3',
    CompositeArmor: '#0e9aa7',
  };

  const TERRAIN_LABELS = {
    Street: '市街地',
    Outdoor: '屋外',
    Indoor: '屋内',
  };

  const MODE_LABELS = {
    total_assault: '総力戦',
    grand_assault: '大決戦',
    multifloor: '制約解除決戦',
    firing_drill: '合同火力演習',
    tactical: '戦術対抗戦',
    custom: 'カスタム編成',
  };

  const DIFFICULTIES = [
    { id: 'Lunatic', label: 'Lunatic', color: '#7e1248', accent: '#ff5c9e' },
    { id: 'Torment', label: 'Torment', color: '#991b2e', accent: '#ff6b6b' },
    { id: 'Insane', label: 'Insane', color: '#1e3a5f', accent: '#f43f5e' },
    { id: 'Extreme', label: 'Extreme', color: '#8f5212', accent: '#fbbf24' },
    { id: 'Hardcore', label: 'Hardcore', color: '#3b4f6e', accent: '#60a5fa' },
    { id: 'VeryHard', label: 'VeryHard', color: '#3f5d45', accent: '#4ade80' },
    { id: 'Hard', label: 'Hard', color: '#475569', accent: '#94a3b8' },
    { id: 'Normal', label: 'Normal', color: '#475569', accent: '#cbd5e1' },
  ];

  // Load cached live SchaleDB students if present
  let students = Array.isArray(window.SCHALE_STUDENTS) ? [...window.SCHALE_STUDENTS] : [];
  let raids = Array.isArray(window.SCHALE_RAIDS) ? [...window.SCHALE_RAIDS] : [];
  let loc = window.SCHALE_LOC || { school: {}, role: {}, bullet: {}, armor: {}, club: {} };

  try {
    const cached = localStorage.getItem(STORAGE_KEY_STUDENTS);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed.students) && parsed.students.length >= students.length) {
        students = parsed.students;
      }
    }
  } catch (_) {
    // ignore cache errors
  }

  let studentMap = new Map(students.map((s) => [s.id, s]));
  let raidMap = new Map(raids.map((r) => [r.devName + ':' + r.id, r]));

  function rebuildMaps() {
    studentMap = new Map(students.map((s) => [s.id, s]));
    raidMap = new Map(raids.map((r) => [r.devName + ':' + r.id, r]));
  }

  function getStudent(id) {
    return id ? studentMap.get(Number(id)) || null : null;
  }

  function getStudentByName(name) {
    return students.find((s) => s.name === name) || null;
  }

  function getRaid(key) {
    return raidMap.get(key) || raids.find((r) => String(r.id) === String(key) || r.devName === key) || raids[0] || null;
  }

  // Japanese text normalization for fuzzy student search
  function normalizeJp(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .replace(/[ァ-ン]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
      .replace(/[（()）\s・･]/g, '');
  }

  function createEmptySlot(overrides = {}) {
    return {
      studentId: null,
      level: 90,
      star: 5,       // 1..5
      ue: 3,         // 0..4 (固有武器星)
      skills: [5, 10, 10, 10], // Ex, NS, PS, SS
      equip: [9, 9, 9],
      bond: 50,
      gear: 0,       // 0 none, 1 T1, 2 T2
      assist: false, // 助っ人
      startSkill: 0, // 0 none, 1..5 order
      potential: [0, 0, 0], // HP, ATK, HEAL
      ...overrides,
    };
  }

  function createParty(label, isMultiFloor = false, overrides = {}) {
    const sCount = isMultiFloor ? 6 : 4;
    const pCount = isMultiFloor ? 4 : 2;
    return {
      id: 'p_' + Math.random().toString(36).slice(2, 9),
      label,
      memo: '',
      time: '',
      hpLeft: '',
      strikers: Array.from({ length: sCount }, () => createEmptySlot()),
      specials: Array.from({ length: pCount }, () => createEmptySlot()),
      ...overrides,
    };
  }

  function makeSlot(nameOrId, opts = {}) {
    const st = typeof nameOrId === 'number' ? getStudent(nameOrId) : getStudentByName(nameOrId);
    if (!st) return createEmptySlot();
    return createEmptySlot({
      studentId: st.id,
      star: opts.star ?? (opts.ue ? 5 : Math.max(st.star, 5)),
      ue: opts.ue ?? 3,
      level: opts.level ?? 90,
      skills: opts.skills ? [...opts.skills] : [5, 10, 10, 10],
      equip: opts.equip ? [...opts.equip] : [9, 9, 9],
      bond: opts.bond ?? 50,
      gear: opts.gear ?? (st.hasGear ? 2 : 0),
      assist: !!opts.assist,
      startSkill: opts.startSkill ?? 0,
      potential: opts.potential ? [...opts.potential] : [0, 0, 0],
    });
  }

  function createDefaultOptions() {
    return {
      theme: 'dark-ba',         // dark-ba | light-ba | black-x | transparent
      ueStyle: 'both',          // star | text | both
      showName: true,
      showLevel: true,
      showStar: true,
      showSkills: true,
      showEquip: false,
      showBond: false,
      showGear: true,
      showPotential: false,
      showStartSkillBox: true,
      showAttrStripe: true,
      showPartyMemo: true,
      showEmptySlots: true,
      showBossArt: true,
      showRoleBadge: false,
      showFooter: true,
      showHeaderRank: true,
      showHeaderScore: true,
      showHeaderTime: true,
      showHeaderPlayer: true,
      showHeaderBoss: true,
      exportScale: 2,
      fileName: 'ba_formation',
    };
  }

  function createDefaultHeader(overrides = {}) {
    return {
      mode: 'total_assault',
      customTitle: '総力戦 クリア編成',
      raidKey: raids[0] ? `${raids[0].devName}:${raids[0].id}` : 'Binah:1',
      terrain: 'Outdoor',
      armor: 'HeavyArmor',
      difficulty: 'Torment',
      floorLabel: '100段階',
      rank: '1位',
      score: '40,051,200',
      time: '02:14.333',
      playerName: 'センセイ',
      playerLevel: '90',
      subtitle: '最終ランキング上位編成メモ',
      footerText: 'ブルーアーカイブ 編成シミュレーター',
      ...overrides,
    };
  }

  function buildPresetBinah1P() {
    const binah = raids.find((r) => r.devName === 'Binah') || raids[0];
    return {
      version: 1,
      multiFloor: false,
      header: createDefaultHeader({
        mode: 'total_assault',
        raidKey: binah ? `${binah.devName}:${binah.id}` : 'Binah:1',
        terrain: 'Outdoor',
        armor: 'HeavyArmor',
        difficulty: 'Torment',
        rank: '1位',
        score: '40,051,200',
        time: '02:14.333',
        playerName: 'センセイ',
        playerLevel: '90',
        subtitle: '屋外・重装甲 / 1凸クリア編成',
      }),
      parties: [
        createParty('1部隊', false, {
          memo: 'ミカ助っ人 / 開始スキル: セイア→カンナ→キサキ',
          time: '02:14.333',
          hpLeft: '撃破',
          strikers: [
            makeSlot(10059, { ue: 3, bond: 50, assist: true, potential: [0, 25, 0] }), // ミカ
            makeSlot(10110, { ue: 2, bond: 35, startSkill: 1 }),                       // セイア
            makeSlot(10007, { ue: 3, bond: 42 }),                                      // マキ
            makeSlot(10096, { ue: 2, bond: 30, startSkill: 2 }),                       // カンナ（水着）
          ],
          specials: [
            makeSlot(20039, { ue: 2, bond: 40, startSkill: 3 }),                       // キサキ
            makeSlot(20041, { ue: 2, bond: 38 }),                                      // リオ
          ],
        }),
      ],
      options: createDefaultOptions(),
    };
  }

  function buildPresetHovercraft2P() {
    const hc = raids.find((r) => r.devName === 'RaidHoverCraft') || raids[0];
    return {
      version: 1,
      multiFloor: false,
      header: createDefaultHeader({
        mode: 'total_assault',
        raidKey: hc ? `${hc.devName}:${hc.id}` : 'RaidHoverCraft:10',
        terrain: 'Outdoor',
        armor: 'HeavyArmor',
        difficulty: 'Lunatic',
        rank: '124位',
        score: '48,892,400',
        time: '04:58.120',
        playerName: 'センセイ',
        playerLevel: '90',
        subtitle: '2凸クリア例（前半CC・後半削り）',
      }),
      parties: [
        createParty('1凸', false, {
          memo: '前半ワカモ戦 / CC付与＆装甲デバフ',
          time: '03:00.000',
          hpLeft: '残り 42%',
          strikers: [
            makeSlot(10045, { ue: 2, bond: 50, startSkill: 1 }), // ホシノ（水着）
            makeSlot(10085, { ue: 1, bond: 35, startSkill: 2 }), // ハレ（キャンプ）
            makeSlot(10059, { ue: 3, bond: 50 }),                // ミカ
            makeSlot(10096, { ue: 2, bond: 30 }),                // カンナ（水着）
          ],
          specials: [
            makeSlot(20020, { ue: 2, bond: 40, startSkill: 3 }), // ヒマリ
            makeSlot(20008, { ue: 2, bond: 40 }),                // アコ
          ],
        }),
        createParty('2凸', false, {
          memo: '後半ホバークラフト本体 / 助っ人メイン火力',
          time: '01:58.120',
          hpLeft: '撃破',
          strikers: [
            makeSlot(10059, { ue: 4, bond: 50, assist: true, potential: [25, 25, 0] }), // ミカ（助っ人）
            makeSlot(10007, { ue: 3, bond: 42 }),                                       // マキ
            makeSlot(10110, { ue: 2, bond: 35, startSkill: 1 }),                        // セイア
            makeSlot(10035, { ue: 1, bond: 25, startSkill: 2 }),                        // ウイ
          ],
          specials: [
            makeSlot(20039, { ue: 2, bond: 40, startSkill: 3 }),                        // キサキ
            makeSlot(20041, { ue: 2, bond: 38 }),                                       // リオ
          ],
        }),
      ],
      options: createDefaultOptions(),
    };
  }

  function buildPresetMultiFloor() {
    const set = raids.find((r) => r.devName === 'EN0008') || raids[0];
    return {
      version: 1,
      multiFloor: true,
      header: createDefaultHeader({
        mode: 'multifloor',
        raidKey: set ? `${set.devName}:${set.id}` : 'EN0008:1000000',
        terrain: 'Outdoor',
        armor: 'Unarmed',
        difficulty: 'Torment',
        floorLabel: '100段階',
        rank: '',
        score: '',
        time: '03:45.200',
        playerName: 'センセイ',
        playerLevel: '90',
        subtitle: '制約解除決戦・10人編成サンプル',
      }),
      parties: [
        createParty('10人編成', true, {
          memo: '神秘アタッカー軸 / 開始スキル回し重視',
          time: '03:45.200',
          hpLeft: '100段階クリア',
          strikers: [
            makeSlot(10045, { ue: 2 }),
            makeSlot(10110, { ue: 2, startSkill: 1 }),
            makeSlot(10086, { ue: 3, assist: true }),
            makeSlot(10085, { ue: 1, startSkill: 2 }),
            makeSlot(10096, { ue: 2 }),
            makeSlot(10007, { ue: 3 }),
          ],
          specials: [
            makeSlot(20039, { ue: 2, startSkill: 3 }),
            makeSlot(20041, { ue: 2 }),
            makeSlot(20022, { ue: 2, startSkill: 4 }),
            makeSlot(20027, { ue: 2, startSkill: 5 }),
          ],
        }),
      ],
      options: {
        ...createDefaultOptions(),
        showHeaderRank: false,
        showHeaderScore: false,
        showEquip: false,
      },
    };
  }

  function buildPresetEmpty() {
    return {
      version: 1,
      multiFloor: false,
      header: createDefaultHeader({
        rank: '',
        score: '',
        time: '',
        subtitle: '',
      }),
      parties: [createParty('1部隊', false)],
      options: createDefaultOptions(),
    };
  }

  const PRESETS = [
    {
      id: 'binah-1p',
      title: 'ビナー Torment 1凸（サンプル）',
      meta: '総力戦 / 6人編成 / 助っ人・開始スキル付き',
      build: buildPresetBinah1P,
    },
    {
      id: 'hovercraft-2p',
      title: 'ホバークラフト Lunatic 2凸',
      meta: '総力戦 / 2部隊・複数凸レイアウト例',
      build: buildPresetHovercraft2P,
    },
    {
      id: 'multifloor-10',
      title: 'セトの憤怒 100段階（10人編成）',
      meta: '制約解除決戦 / STRIKER 6 + SPECIAL 4',
      build: buildPresetMultiFloor,
    },
    {
      id: 'empty',
      title: '空の1部隊から始める',
      meta: 'すべてクリアした状態で新規作成',
      build: buildPresetEmpty,
    },
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CURRENT);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.parties) && parsed.parties.length > 0 && parsed.header && parsed.options) {
          parsed.options = { ...createDefaultOptions(), ...parsed.options };
          parsed.header = { ...createDefaultHeader(), ...parsed.header };
          return parsed;
        }
      }
    } catch (_) {
      // ignore corrupted storage
    }
    return buildPresetBinah1P();
  }

  function saveCurrentState(state) {
    try {
      localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(state));
    } catch (_) {
      // ignore quota error
    }
  }

  function loadSavedList() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAVED);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveSavedList(list) {
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(list));
    } catch (_) {
      // ignore quota error
    }
  }

  // Returns map of studentId -> array of slot references where studentId is used
  function getUsedStudentOccurrences(state) {
    const map = new Map();
    state.parties.forEach((party, pIdx) => {
      ['strikers', 'specials'].forEach((group) => {
        party[group].forEach((slot, sIdx) => {
          if (!slot.studentId) return;
          if (!map.has(slot.studentId)) map.set(slot.studentId, []);
          map.get(slot.studentId).push({ pIdx, group, sIdx, assist: !!slot.assist });
        });
      });
    });
    return map;
  }

  // Live sync from SchaleDB JP endpoint
  async function syncFromSchaleDB() {
    const res = await fetch('https://schaledb.com/data/jp/students.min.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawStudents = await res.json();
    const list = Object.values(rawStudents)
      .sort((a, b) => (a.DefaultOrder ?? 9999) - (b.DefaultOrder ?? 9999) || a.Id - b.Id)
      .map((s) => ({
        id: s.Id,
        name: s.Name,
        family: s.FamilyName || '',
        familyRuby: s.FamilyNameRuby || '',
        personal: s.PersonalName || s.Name,
        personalRuby: s.PersonalNameRuby || '',
        tags: Array.isArray(s.SearchTags) ? s.SearchTags : [],
        school: s.School || 'ETC',
        club: s.Club || '',
        star: s.StarGrade || 3,
        squad: s.SquadType || 'Main',
        role: s.TacticRole || 'DamageDealer',
        pos: s.Position || 'Middle',
        bullet: s.BulletType || 'Explosion',
        armor: s.ArmorType || 'LightArmor',
        weapon: s.WeaponType || '',
        range: s.Range || 0,
        order: s.DefaultOrder ?? 9999,
        limited: s.IsLimited || 0,
        hasGear: !!(s.Gear && Object.keys(s.Gear).length > 0),
        adapt: [
          s.StreetBattleAdaptation ?? 0,
          s.OutdoorBattleAdaptation ?? 0,
          s.IndoorBattleAdaptation ?? 0,
        ],
        exName: s.Skills?.Ex?.Name || '',
        exCost: Array.isArray(s.Skills?.Ex?.Cost) ? s.Skills.Ex.Cost[s.Skills.Ex.Cost.length - 1] : 0,
      }));
    students = list;
    rebuildMaps();
    try {
      localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify({ updatedAt: new Date().toISOString(), students: list }));
    } catch (_) {
      // ignore quota error
    }
    return list.length;
  }

  window.BAState = {
    SCHALE_IMG,
    ATTR_LABELS,
    ATTR_COLORS,
    TERRAIN_LABELS,
    MODE_LABELS,
    DIFFICULTIES,
    PRESETS,
    getStudents: () => students,
    getRaids: () => raids,
    getLoc: () => loc,
    getStudent,
    getRaid,
    normalizeJp,
    createEmptySlot,
    createParty,
    createDefaultOptions,
    createDefaultHeader,
    loadInitialState,
    saveCurrentState,
    loadSavedList,
    saveSavedList,
    getUsedStudentOccurrences,
    syncFromSchaleDB,
    deepClone,
  };
})();

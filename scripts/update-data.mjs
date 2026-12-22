// Generates compact js/data.js from SchaleDB JP JSON files.
// Can fetch directly from https://schaledb.com/data/jp/ or read local _tmp_*.json files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const useLocal = fs.existsSync(path.join(rootDir, '_tmp_students.json')) && fs.existsSync(path.join(rootDir, '_tmp_raids.json'));

async function loadJson(localName, url) {
  if (useLocal) {
    return JSON.parse(fs.readFileSync(path.join(rootDir, localName), 'utf8'));
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

const rawStudents = await loadJson('_tmp_students.json', 'https://schaledb.com/data/jp/students.min.json');
const rawRaids = await loadJson('_tmp_raids.json', 'https://schaledb.com/data/jp/raids.min.json');
const rawLoc = await loadJson('_tmp_loc.json', 'https://schaledb.com/data/jp/localization.min.json');

const students = Object.values(rawStudents)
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
    squad: s.SquadType || 'Main', // Main (STRIKER) | Support (SPECIAL)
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
    ], // [Street, Outdoor, Indoor]
    exName: s.Skills?.Ex?.Name || '',
    exCost: Array.isArray(s.Skills?.Ex?.Cost) ? s.Skills.Ex.Cost[s.Skills.Ex.Cost.length - 1] : 0,
  }));

const raids = (rawRaids.Raid || []).map((r) => ({
  id: r.Id,
  name: r.Name,
  devName: r.DevName,
  pathName: r.PathName,
  terrain: r.Terrain || ['Outdoor'],
  armor: r.ArmorType || 'HeavyArmor',
  bullet: r.BulletTypeInsane || r.BulletType || 'Normal',
  category: 'raid',
}));

// Deduplicate MultiFloorRaid by DevName while keeping available armors
const mfrMap = new Map();
for (const m of (rawRaids.MultiFloorRaid || [])) {
  if (!mfrMap.has(m.DevName)) {
    mfrMap.set(m.DevName, {
      id: m.Id,
      name: m.Name,
      devName: m.DevName,
      pathName: m.PathName,
      terrain: m.Terrain || ['Outdoor'],
      armors: [m.ArmorType],
      armor: m.ArmorType,
      bullet: Array.isArray(m.BulletType) ? m.BulletType[m.BulletType.length - 1] : (m.BulletType || 'Normal'),
      category: 'multifloor',
    });
  } else {
    const existing = mfrMap.get(m.DevName);
    if (!existing.armors.includes(m.ArmorType)) existing.armors.push(m.ArmorType);
  }
}

const allRaids = [...raids, ...mfrMap.values()];

const loc = {
  school: rawLoc.School || {},
  role: rawLoc.TacticRole || {},
  bullet: rawLoc.BulletType || {},
  armor: rawLoc.ArmorType || {},
  club: rawLoc.Club || {},
};

const outDir = path.join(rootDir, 'js');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'data.js');

const content = `// Auto-generated from SchaleDB JP data (https://schaledb.com/data/jp/)
// Run: node scripts/update-data.mjs to refresh
window.SCHALE_META = ${JSON.stringify({
  updatedAt: new Date().toISOString(),
  source: 'https://schaledb.com',
  studentCount: students.length,
  raidCount: allRaids.length,
})};
window.SCHALE_LOC = ${JSON.stringify(loc)};
window.SCHALE_RAIDS = ${JSON.stringify(allRaids)};
window.SCHALE_STUDENTS = ${JSON.stringify(students)};
`;

fs.writeFileSync(outFile, content, 'utf8');
console.log(`Generated js/data.js: ${students.length} students, ${allRaids.length} raids, ${(Buffer.byteLength(content, 'utf8') / 1024).toFixed(1)} KB`);

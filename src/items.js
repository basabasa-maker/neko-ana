// 食べ物の定義。need = 穴の半径がこれ以上なら入る、という目安。pts = 点数。kind = 分類
export const ITEMS = {
  // 果物(すべて丸ごと)
  blueberry: { name: 'ブルーベリー', kind: '果物', shape: 'ball', r: 0.2, pts: 1, need: 0.25 },
  strawberry:{ name: 'いちご', kind: '果物', shape: 'ball', r: 0.32, pts: 3, need: 0.4 },
  kiwi:      { name: 'キウイ', kind: '果物', shape: 'ball', r: 0.38, pts: 4, need: 0.48 },
  mikan:     { name: 'みかん', kind: '果物', shape: 'ball', r: 0.46, pts: 5, need: 0.58 },
  lemon:     { name: 'レモン', kind: '果物', shape: 'ball', r: 0.44, pts: 5, need: 0.56 },
  peach:     { name: 'もも', kind: '果物', shape: 'ball', r: 0.6, pts: 9, need: 0.76 },
  apple:     { name: 'りんご', kind: '果物', shape: 'ball', r: 0.62, pts: 10, need: 0.8 },
  pineapple: { name: 'パイナップル', kind: '果物', shape: 'cyl', r: 0.72, h: 1.7, pts: 28, need: 1.0 },
  watermelon:{ name: 'すいか', kind: '果物', shape: 'ball', r: 1.5, pts: 80, need: 1.75 },
  // 野菜
  tomato:    { name: 'ミニトマト', kind: '野菜', shape: 'ball', r: 0.27, pts: 2, need: 0.33 },
  shiitake:  { name: 'しいたけ', kind: '野菜', shape: 'cyl', r: 0.42, h: 0.5, pts: 4, need: 0.52 },
  piman:     { name: 'ピーマン', kind: '野菜', shape: 'ball', r: 0.44, pts: 5, need: 0.56 },
  carrot:    { name: 'にんじん', kind: '野菜', shape: 'cap', r: 0.22, len: 1.5, pts: 6, need: 0.62 },
  onion:     { name: 'たまねぎ', kind: '野菜', shape: 'ball', r: 0.58, pts: 9, need: 0.74 },
  nasu:      { name: 'なす', kind: '野菜', shape: 'cap', r: 0.36, len: 1.7, pts: 11, need: 0.85 },
  corn:      { name: 'とうもろこし', kind: '野菜', shape: 'cap', r: 0.36, len: 2.0, pts: 13, need: 0.95 },
  pumpkin:   { name: 'かぼちゃ', kind: '野菜', shape: 'cyl', r: 1.15, h: 1.35, pts: 45, need: 1.4 },
  // 肉
  meatball:  { name: 'ミートボール', kind: '肉', shape: 'ball', r: 0.27, pts: 2, need: 0.34 },
  wiener:    { name: 'ウインナー', kind: '肉', shape: 'cap', r: 0.19, len: 1.0, pts: 4, need: 0.48 },
  karaage:   { name: 'からあげ', kind: '肉', shape: 'ball', r: 0.42, pts: 5, need: 0.54 },
  hamburg:   { name: 'ハンバーグ', kind: '肉', shape: 'cyl', r: 0.66, h: 0.36, pts: 9, need: 0.82 },
  bonemeat:  { name: '骨つき肉', kind: '肉', shape: 'cap', r: 0.5, len: 2.2, pts: 20, need: 1.0 },
  chicken:   { name: 'ローストチキン', kind: '肉', shape: 'cyl', r: 1.3, h: 1.5, pts: 60, need: 1.6 },
  // 魚料理
  ikura:     { name: 'いくら軍艦', kind: '魚料理', shape: 'cyl', r: 0.36, h: 0.46, pts: 4, need: 0.46 },
  maguro:    { name: 'まぐろ寿司', kind: '魚料理', shape: 'box', x: 1.0, y: 0.46, z: 0.52, pts: 6, need: 0.62 },
  ebifry:    { name: 'えびフライ', kind: '魚料理', shape: 'cap', r: 0.25, len: 1.6, pts: 7, need: 0.66 },
  salmon:    { name: '焼き鮭', kind: '魚料理', shape: 'box', x: 1.5, y: 0.34, z: 0.8, pts: 10, need: 0.9 },
  tai:       { name: '鯛の塩焼き', kind: '魚料理', shape: 'cyl', r: 1.3, h: 0.6, pts: 50, need: 1.5 },
  aji:       { name: 'あじ', kind: '魚料理', shape: 'box', x: 1.5, y: 0.56, z: 0.4, pts: 6, need: 0.7 },
  tako:      { name: 'たこ', kind: '魚料理', shape: 'ball', r: 1.6, pts: 110, need: 1.95 },
  honmaguro: { name: '本まぐろ', kind: '魚料理', shape: 'cap', r: 0.95, len: 5.6, pts: 160, need: 2.3 },
  // 隠れた猫のおやつ(数には入らない)
  stick:     { name: 'とろとろスティック', bonus: 'stick', shape: 'cap', r: 0.16, len: 1.0, pts: 20, need: 0.4 },
  can:       { name: '猫缶', bonus: 'can', shape: 'cyl', r: 0.4, h: 0.36, pts: 30, need: 0.5 },
};
// 特大版。面が進むと、見慣れた食べ物が大きくなって出てくる
const big = (of, k, name) => { const b = ITEMS[of], d = { ...b, name, of, k, need: b.need * k, pts: Math.round(b.pts * k ** 2.2) }; for (const p of ['r', 'h', 'len', 'x', 'y', 'z']) if (b[p]) d[p] = b[p] * k; ITEMS[of + 'L'] = d; };
big('apple', 2.2, '特大りんご'); big('strawberry', 3.2, '特大いちご'); big('mikan', 2.6, '特大みかん'); big('watermelon', 1.4, '特大すいか'); big('peach', 2.4, '特大もも');
big('pumpkin', 1.6, '特大かぼちゃ'); big('tomato', 4, '特大トマト'); big('nasu', 2, '特大なす'); big('corn', 2, '特大とうもろこし');
big('hamburg', 2.2, '特大ハンバーグ'); big('bonemeat', 2, '特大骨つき肉'); big('chicken', 1.4, '特大ローストチキン'); big('meatball', 4, '特大ミートボール');
big('maguro', 2.2, '特大まぐろ寿司'); big('ikura', 2.6, '特大いくら軍艦'); big('salmon', 2, '特大焼き鮭');
for (const k in ITEMS) {
  const d = ITEMS[k]; d.id = k;
  d.half = d.shape === 'ball' || d.shape === 'cap' ? d.r : d.shape === 'box' ? d.y / 2 : d.h / 2;
  d.reach = d.shape === 'cap' ? d.len / 2 : d.shape === 'box' ? Math.hypot(d.x, d.z) / 2 : d.r;
}
// 穴の半径(サイズ1〜)。後ろの2つは、おやつや お助けで特別に大きくなった時だけ使う
export const RADII = [0.62, 0.84, 1.08, 1.36, 1.7, 2.1, 2.5, 2.95, 3.5, 4.1, 4.75, 5.4];
export const BASE_MAX = 9;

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
  // 料理(めん・ごはん・焼き物)
  curry:     { name: 'カレーライス', kind: '料理', shape: 'cyl', r: 1.0, h: 0.62, pts: 26, need: 1.2 },
  ramen:     { name: 'ラーメン', kind: '料理', shape: 'cyl', r: 0.95, h: 0.9, pts: 30, need: 1.18 },
  udon:      { name: 'きつねうどん', kind: '料理', shape: 'cyl', r: 0.92, h: 0.86, pts: 28, need: 1.14 },
  soba:      { name: 'ざるそば', kind: '料理', shape: 'box', x: 1.9, y: 0.62, z: 1.3, pts: 26, need: 1.2 },
  yakisoba:  { name: '焼きそば', kind: '料理', shape: 'cyl', r: 0.98, h: 0.6, pts: 24, need: 1.18 },
  oden:      { name: 'おでん', kind: '料理', shape: 'cyl', r: 1.3, h: 1.1, pts: 56, need: 1.55 },
  yakitori:  { name: '焼き鳥', kind: '料理', shape: 'cap', r: 0.27, len: 2.0, pts: 9, need: 0.72 },
  steak:     { name: 'ステーキ', kind: '料理', shape: 'box', x: 2.2, y: 0.6, z: 1.4, pts: 34, need: 1.32 },
  takoyaki:  { name: 'たこ焼き', kind: '料理', shape: 'ball', r: 0.42, pts: 5, need: 0.54 },
  onigiri:   { name: 'おにぎり', kind: '料理', shape: 'box', x: 1.0, y: 0.44, z: 0.94, pts: 8, need: 0.78 },
  gyoza:     { name: 'ぎょうざ', kind: '料理', shape: 'box', x: 1.0, y: 0.42, z: 0.46, pts: 6, need: 0.6 },
  // 卵料理
  uzura:     { name: 'うずらの卵', kind: '卵料理', shape: 'ball', r: 0.24, pts: 2, need: 0.31 },
  yude:      { name: 'ゆで卵', kind: '卵料理', shape: 'cyl', r: 0.42, h: 0.42, pts: 5, need: 0.54 },
  medama:    { name: '目玉焼き', kind: '卵料理', shape: 'cyl', r: 0.66, h: 0.3, pts: 8, need: 0.82 },
  tamagoyaki:{ name: '卵焼き', kind: '卵料理', shape: 'box', x: 1.0, y: 0.5, z: 0.6, pts: 7, need: 0.66 },
  omurice:   { name: 'オムライス', kind: '卵料理', shape: 'cyl', r: 1.0, h: 0.72, pts: 28, need: 1.2 },
  // 鮨
  sSalmon:   { name: 'サーモン', kind: '鮨', shape: 'box', x: 1.0, y: 0.46, z: 0.52, pts: 6, need: 0.62 },
  sEbi:      { name: 'えび', kind: '鮨', shape: 'box', x: 1.0, y: 0.46, z: 0.52, pts: 6, need: 0.62 },
  sTamago:   { name: 'たまご', kind: '鮨', shape: 'box', x: 1.0, y: 0.52, z: 0.52, pts: 6, need: 0.62 },
  sIka:      { name: 'いか', kind: '鮨', shape: 'box', x: 1.0, y: 0.46, z: 0.52, pts: 6, need: 0.62 },
  sAnago:    { name: 'あなご', kind: '鮨', shape: 'box', x: 1.0, y: 0.46, z: 0.52, pts: 6, need: 0.62 },
  uni:       { name: 'うに軍艦', kind: '鮨', shape: 'cyl', r: 0.36, h: 0.46, pts: 5, need: 0.46 },
  tekka:     { name: '鉄火巻き', kind: '鮨', shape: 'cyl', r: 0.3, h: 0.4, pts: 3, need: 0.38 },
  inari:     { name: 'いなり寿司', kind: '鮨', shape: 'box', x: 0.86, y: 0.5, z: 0.54, pts: 6, need: 0.6 },
  // パン
  burger:    { name: 'ハンバーガー', kind: 'パン', shape: 'cyl', r: 0.76, h: 0.96, pts: 17, need: 0.95 },
  hotdog:    { name: 'ホットドッグ', kind: 'パン', shape: 'cap', r: 0.42, len: 1.9, pts: 15, need: 0.95 },
  sandwich:  { name: 'サンドイッチ', kind: 'パン', shape: 'box', x: 1.0, y: 0.78, z: 0.8, pts: 11, need: 0.78 },
  croissant: { name: 'クロワッサン', kind: 'パン', shape: 'cap', r: 0.42, len: 1.6, pts: 10, need: 0.85 },
  melonpan:  { name: 'メロンパン', kind: 'パン', shape: 'cyl', r: 0.62, h: 0.6, pts: 9, need: 0.78 },
  toast:     { name: 'バタートースト', kind: 'パン', shape: 'box', x: 1.1, y: 0.3, z: 1.1, pts: 9, need: 0.88 },
  pizza:     { name: 'ピザ', kind: 'パン', shape: 'cyl', r: 1.3, h: 0.3, pts: 40, need: 1.5 },
  // スイーツ
  konpeito:  { name: '金平糖', kind: 'スイーツ', shape: 'ball', r: 0.21, pts: 1, need: 0.27 },
  cake:      { name: 'いちごのケーキ', kind: 'スイーツ', shape: 'cyl', r: 1.3, h: 1.2, pts: 60, need: 1.55 },
  shortcake: { name: 'ショートケーキ', kind: 'スイーツ', shape: 'box', x: 1.1, y: 0.95, z: 0.78, pts: 12, need: 0.82 },
  donutP:    { name: 'いちごドーナツ', kind: 'スイーツ', shape: 'cyl', r: 0.6, h: 0.42, pts: 8, need: 0.75 },
  donutC:    { name: 'チョコドーナツ', kind: 'スイーツ', shape: 'cyl', r: 0.6, h: 0.42, pts: 8, need: 0.75 },
  purin:     { name: 'プリン', kind: 'スイーツ', shape: 'cyl', r: 0.66, h: 0.72, pts: 11, need: 0.84 },
  soft:      { name: 'ソフトクリーム', kind: 'スイーツ', shape: 'cyl', r: 0.44, h: 1.4, pts: 10, need: 0.72 },
  macaronP:  { name: 'いちごマカロン', kind: 'スイーツ', shape: 'cyl', r: 0.36, h: 0.42, pts: 4, need: 0.46 },
  macaronG:  { name: '抹茶マカロン', kind: 'スイーツ', shape: 'cyl', r: 0.36, h: 0.42, pts: 4, need: 0.46 },
  macaronY:  { name: 'レモンマカロン', kind: 'スイーツ', shape: 'cyl', r: 0.36, h: 0.42, pts: 4, need: 0.46 },
  taiyaki:   { name: 'たい焼き', kind: 'スイーツ', shape: 'box', x: 1.5, y: 0.44, z: 0.86, pts: 11, need: 0.92 },
  dango:     { name: '三色だんご', kind: 'スイーツ', shape: 'cap', r: 0.3, len: 1.6, pts: 8, need: 0.68 },
  dorayaki:  { name: 'どら焼き', kind: 'スイーツ', shape: 'cyl', r: 0.6, h: 0.46, pts: 8, need: 0.75 },
  pancake:   { name: 'ホットケーキ', kind: 'スイーツ', shape: 'cyl', r: 0.96, h: 0.8, pts: 26, need: 1.16 },
  daifuku:   { name: 'いちご大福', kind: 'スイーツ', shape: 'ball', r: 0.42, pts: 5, need: 0.54 },
  parfait:   { name: 'パフェ', kind: 'スイーツ', shape: 'cyl', r: 0.55, h: 1.8, pts: 20, need: 0.9 },
  kakigori:  { name: 'かき氷', kind: 'スイーツ', shape: 'cyl', r: 0.66, h: 1.3, pts: 16, need: 0.9 },
  // お菓子(名前も包みの絵もオリジナル)
  marble:    { name: 'まるチョコ', kind: 'お菓子', shape: 'cyl', r: 0.26, h: 0.24, pts: 2, need: 0.33 },
  cookie:    { name: 'チョコチップクッキー', kind: 'お菓子', shape: 'cyl', r: 0.44, h: 0.24, pts: 4, need: 0.55 },
  candy:     { name: 'いちごあめ', kind: 'お菓子', shape: 'cap', r: 0.24, len: 1.2, pts: 4, need: 0.52 },
  senbei:    { name: 'のりせんべい', kind: 'お菓子', shape: 'cyl', r: 0.56, h: 0.2, pts: 6, need: 0.7 },
  choco:     { name: '板チョコ', kind: 'お菓子', shape: 'box', x: 1.5, y: 0.26, z: 0.8, pts: 9, need: 0.9 },
  chocobox:  { name: 'チョコスティック', kind: 'お菓子', shape: 'box', x: 0.9, y: 0.36, z: 1.7, pts: 13, need: 1.0 },
  popcorn:   { name: 'ポップコーン', kind: 'お菓子', shape: 'cyl', r: 0.62, h: 1.2, pts: 15, need: 0.86 },
  chips:     { name: 'ポテトチップス', kind: 'お菓子', shape: 'box', x: 1.3, y: 0.56, z: 1.7, pts: 18, need: 1.1 },
  chipsN:    { name: 'のりしおチップス', kind: 'お菓子', shape: 'box', x: 1.3, y: 0.56, z: 1.7, pts: 18, need: 1.1 },
  chipsR:    { name: 'ピリ辛チップス', kind: 'お菓子', shape: 'box', x: 1.3, y: 0.56, z: 1.7, pts: 18, need: 1.1 },
  // 80面からの主
  kujira:    { name: 'くじら', kind: '主', shape: 'cap', r: 2.3, len: 13, pts: 1500, need: 5.3 },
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
// ここから下は21面から出る。前の面の並びが変わらないよう from で分ける
const NEW = ['料理', '卵料理', '鮨', 'パン', 'スイーツ', 'お菓子', '主']; for (const k in ITEMS) if (NEW.includes(ITEMS[k].kind)) ITEMS[k].from = 20;
const later = (list, tail, pre, from) => { for (const [of, k] of Object.entries(list)) { const had = ITEMS[of + 'L']; big(of, k, pre + ITEMS[of].name); const d = ITEMS[of + 'L']; if (tail !== 'L') { if (had) ITEMS[of + 'L'] = had; else delete ITEMS[of + 'L']; ITEMS[of + tail] = d; } d.from = from; } };
later({ ramen: 2, curry: 2, udon: 2, burger: 2.6, donutP: 2.8, donutC: 2.8, cake: 1.7, purin: 2.5, sSalmon: 2.2, sEbi: 2.2, sTamago: 2.2, chips: 2, chocobox: 2, steak: 1.8, pizza: 1.6, oden: 1.6, melonpan: 2.4, onigiri: 2.4, takoyaki: 3.2, soft: 2.6, omurice: 1.9, daifuku: 3, pancake: 2, popcorn: 2.4, kakigori: 2.2, macaronP: 3, cookie: 3, toast: 2, yude: 3, tamagoyaki: 2.4 }, 'L', '特大', 20);
later({ ramen: 3.6, curry: 3.4, burger: 4.4, cake: 2.8, donutP: 4.8, donutC: 4.8, purin: 4.6, pizza: 2.8, chips: 3.6, chocobox: 3.6, sSalmon: 5, sTamago: 5, takoyaki: 6.5, onigiri: 4.6, steak: 3.2, oden: 2.7, soft: 4.6, melonpan: 5, omurice: 3.4, pancake: 3.6, watermelon: 2.5, tako: 2.1, honmaguro: 1.9, chicken: 2.6 }, 'X', '超特大', 45);
for (const k in ITEMS) {
  const d = ITEMS[k]; d.id = k;
  d.half = d.shape === 'ball' || d.shape === 'cap' ? d.r : d.shape === 'box' ? d.y / 2 : d.h / 2;
  d.reach = d.shape === 'cap' ? d.len / 2 : d.shape === 'box' ? Math.hypot(d.x, d.z) / 2 : d.r;
}
// 穴の半径(サイズ1〜)。20面までは9段階、100面では13段階まで育つ(levels.js の top)
export const RADII = [0.62, 0.84, 1.08, 1.36, 1.7, 2.1, 2.5, 2.95, 3.5, 4.1, 4.75, 5.4, 6.1, 6.9, 7.7, 8.5];
export const BASE_MAX = 9;

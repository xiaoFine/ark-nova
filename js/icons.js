// ============================================================================
// 《方舟动物园》Ark Nova — 哑光鎏金矢量图标库 (Zero-Emoji Matte Gold SVG System)
// 对标《文明 6》与 ui_redesign_concept.jpg 质感：统一 24x24 精细网格、
// 纯内联 SVG + currentColor 单色/明暗双层浮雕，无 ID 冲突，支持任意缩放与着色。
// ============================================================================

/**
 * 全部 SVG 图标内部图元定义 (viewBox="0 0 24 24")
 * 每个条目均为可直接嵌入 <svg viewBox="0 0 24 24"> 的纯矢量路径字符串。
 */
export const ICONS = {
  // ==========================================================================
  // 1. 五大行动卡 (对标概念图左下角 1~5 号行动槽)
  // ==========================================================================

  // 建造：交叉锤镐 (对称精致锤与鹤嘴镐交叉，对标概念图 1 号槽位)
  build: `
    <path fill="currentColor" d="M5.3 19.6a1.25 1.25 0 0 1-1.77 0l-.13-.13a1.25 1.25 0 0 1 0-1.77l9.8-9.8-1.6-1.6c1.9-1.9 4.7-2.4 7.3-1.6a.5.5 0 0 1 .26.76c-.78 1.2-1.26 2.3-1.46 3.54l-1.5-1.5-1.2 1.2 1.4 1.4-1.3 1.3-1.4-1.4-8.4 9.6z"/>
    <path fill="currentColor" d="M18.7 19.6l-6.4-6.4 1.9-1.9 6.4 6.4a1.25 1.25 0 0 1 0 1.77l-.13.13a1.25 1.25 0 0 1-1.77 0z"/>
    <path fill="currentColor" d="M8.8 10.6L5.1 6.9 3.7 8.3a.8.8 0 0 1-1.13 0L2.3 8a.8.8 0 0 1 0-1.13l3.6-3.6a.8.8 0 0 1 1.13 0l.27.27a.8.8 0 0 1 0 1.13L6.6 5.4l3.9 3.9-1.7 1.3z"/>
  `,

  // 卡牌：双张扇形牌 (对标概念图 2 号槽位)
  cards: `
    <rect x="4" y="4.2" width="10.2" height="14.2" rx="1.7" transform="rotate(-11 9.1 11.3)" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.6"/>
    <rect x="9.8" y="4.8" width="10.2" height="14.2" rx="1.7" transform="rotate(8 14.9 11.9)" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.7"/>
    <path fill="currentColor" d="M15.1 9.2l2.1 2.7-2.1 2.7-2.1-2.7 2.1-2.7z"/>
  `,

  // 动物：精致四趾兽爪 (对标概念图 3 号槽位)
  animals: `
    <ellipse cx="6.2" cy="10.1" rx="1.9" ry="2.6" transform="rotate(-20 6.2 10.1)" fill="currentColor"/>
    <ellipse cx="10" cy="6.9" rx="1.95" ry="2.75" transform="rotate(-7 10 6.9)" fill="currentColor"/>
    <ellipse cx="14.3" cy="6.9" rx="1.95" ry="2.75" transform="rotate(7 14.3 6.9)" fill="currentColor"/>
    <ellipse cx="18" cy="10.1" rx="1.9" ry="2.6" transform="rotate(20 18 10.1)" fill="currentColor"/>
    <path fill="currentColor" d="M12 11.4c-2.6 0-5.1 2.2-5.4 4.7-.2 1.7 1 3 2.7 3 1.1 0 1.8-.5 2.7-.5s1.6.5 2.7.5c1.7 0 2.9-1.3 2.7-3-.3-2.5-2.8-4.7-5.4-4.7z"/>
  `,

  // 协会：庄重握手徽章 (对标概念图 4 号槽位)
  association: `
    <path fill="currentColor" fill-opacity="0.28" d="M2.2 12.2l3.1-4.8 2.8 1.8-3.1 4.8-2.8-1.8zm19.6 0l-3.1-4.8-2.8 1.8 3.1 4.8 2.8-1.8z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M2.5 12.1l2.8-4.4 2.7 1.6L11 7.8c.7-.3 1.5-.3 2.2.1l2.8 1.4 2.7-1.6 2.8 4.4-2.8 1.8-4.4 3.5a1.5 1.5 0 0 1-2.1-.1l-4.5-3.4-2.4-1.2-2.8-.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M14.5 9.1l-3.2 2.2a1.2 1.2 0 0 1-1.6-.2.9.9 0 0 1 .1-1.3l2.2-1.9"/>
    <path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" d="M11.6 14.5l1.6 1.3m.5-3l1.8 1.4m-5.2 1.6l1.4 1.1"/>
  `,

  // 赞助商：星耀殿堂徽记 (对标概念图 5 号槽位)
  sponsors: `
    <path fill="currentColor" d="M12 4.6l1.95 4.1 4.5.6-3.3 3.15.82 4.45L12 14.75 8.03 16.9l.82-4.45-3.3-3.15 4.5-.6L12 4.6z"/>
    <path stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M12 1.8v1.4M5.4 4.4l1.1 1.1M18.6 4.4l-1.1 1.1M4.2 19.6h15.6M6.4 21.8h11.2"/>
    <path fill="currentColor" fill-opacity="0.35" d="M6 19.6h12l-1.2-1.8H7.2L6 19.6z"/>
  `,

  // ==========================================================================
  // 2. 核心资源与双轨交汇仪 (对标概念图顶栏 HUD)
  // ==========================================================================

  // 魅力：斜角烫金门票票券
  appeal: `
    <g transform="rotate(-30 12 12)">
      <path fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M3 7.2h18v2.7a2.1 2.1 0 0 0 0 4.2v2.7H3v-2.7a2.1 2.1 0 0 0 0-4.2V7.2z"/>
      <rect x="6.5" y="9.5" width="8.5" height="5" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.25" stroke-opacity="0.85"/>
      <path stroke="currentColor" stroke-width="1.35" stroke-dasharray="1.4 1.4" stroke-linecap="round" d="M17.2 8.8v6.4"/>
    </g>
  `,

  // 保护点数：立体棱面自然保护盾牌
  conservation: `
    <path fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" d="M12 2.4L4.4 5.4v6.1c0 4.9 3.2 8.7 7.6 10.2 4.4-1.5 7.6-5.3 7.6-10.2V5.4L12 2.4z"/>
    <path fill="currentColor" fill-opacity="0.4" d="M12 2.4v19.3c4.4-1.5 7.6-5.3 7.6-10.2V5.4L12 2.4z"/>
    <path fill="currentColor" d="M12 6.8c2.4 1.3 3.4 3.5 3 6.1-1.9.3-3.6-.3-4.6-1.7.7 1.9 1.6 3.2 1.6 4.7-2.6-1.1-3.7-3.4-3.1-6.1.6-1.6 1.7-2.6 3.1-3z"/>
  `,

  // 声望：月桂星章
  reputation: `
    <path fill="currentColor" d="M12 3.2l2.15 4.4 4.85.7-3.5 3.4.83 4.8L12 14.2l-4.33 2.3.83-4.8-3.5-3.4 4.85-.7L12 3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" d="M4.2 15.2c1.2 3.2 4.1 5.3 7.8 5.5 3.7-.2 6.6-2.3 7.8-5.5"/>
    <circle cx="12" cy="20.7" r="1.1" fill="currentColor"/>
  `,

  // 方舟金币：双横杠方舟币章 (对标概念图 A 货币符号与圆币)
  coin: `
    <circle cx="12" cy="12" r="9.4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.75"/>
    <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.55"/>
    <path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M8.6 16.4L12 7.2l3.4 9.2M8.1 12.6h7.8M8.8 14.5h6.4"/>
  `,

  // 纯货币符号 (用于价格签如 ¤28 的无圆框精致版)
  ark_currency: `
    <path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M6.2 19.5L12 4.5l5.8 15M5.2 13h13.6M6.4 16h11.2"/>
  `,

  // 咖啡休息标记：热气咖啡杯
  coffee: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M4.5 9.6h11.6v4.8a4.6 4.6 0 0 1-4.6 4.6H9.1a4.6 4.6 0 0 1-4.6-4.6V9.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M16.1 10.8h1.8a2.2 2.2 0 0 1 0 4.4h-1.8M3.4 20.8h14.4"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M8.2 6.8c0-1.2 1-1.6 1-2.9M12.2 6.8c0-1.2 1-1.6 1-2.9"/>
  `,

  // 协会员工：精干半身剪影 (对标概念图右上角 3/4)
  worker: `
    <circle cx="12" cy="7.4" r="3.7" fill="currentColor"/>
    <path fill="currentColor" d="M4.6 20.4c.3-4.1 3.4-6.7 7.4-6.7s7.1 2.6 7.4 6.7a1 1 0 0 1-1 1.1H5.6a1 1 0 0 1-1-1.1z"/>
    <path fill="currentColor" fill-opacity="0.35" d="M10.4 13.9l1.6 2.3 1.6-2.3"/>
  `,

  // X 增幅标记：六边形鎏金 X 徽章
  xtoken: `
    <polygon points="12,2.2 20.5,7.1 20.5,16.9 12,21.8 3.5,16.9 3.5,7.1" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
    <path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>
  `,

  // 升级 (I -> II)：双翼升阶箭头
  upgrade: `
    <path fill="currentColor" fill-opacity="0.25" d="M12 3.2l7.4 6.8h-4.1v4.2H8.7V10H4.6L12 3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3.2l7.2 6.6h-3.8v4.2H8.6V9.8H4.8L12 3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M6.2 16.8L12 12.2l5.8 4.6M7.6 20.4L12 17l4.4 3.4"/>
  `,

  // ==========================================================================
  // 3. 地形、建筑与生态标签
  // ==========================================================================

  // 六边形围栏 (Flat-Top 六边形)
  hex: `
    <polygon points="7.2,3.6 16.8,3.6 21.6,12 16.8,20.4 7.2,20.4 2.4,12" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <polygon points="8.9,6.6 15.1,6.6 18.2,12 15.1,17.4 8.9,17.4 5.8,12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.65" stroke-linejoin="round"/>
  `,

  // 水域需求：晶莹水滴
  water: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" d="M12 2.6C12 2.6 5.4 10.2 5.4 14.8a6.6 6.6 0 0 0 13.2 0C18.6 10.2 12 2.6 12 2.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M9.1 14.9a3 3 0 0 0 2.9 2.9"/>
  `,

  // 岩石需求：雕刻山岩双峰
  rock: `
    <path fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M2.6 19.2L9.4 6.2l3.8 6.4 2.8-4.2 5.4 10.8H2.6z"/>
    <path fill="currentColor" fill-opacity="0.55" d="M9.4 6.2l2.1 13h-4.2l2.1-13zm6.6 2.2l1.8 10.8h3.6L16 8.4z"/>
  `,

  // 科研标识：锥形烧瓶
  science: `
    <path fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M9.2 3.2h5.6M10.2 3.2v5.4L4.8 18.2a1.8 1.8 0 0 0 1.6 2.6h11.2a1.8 1.8 0 0 0 1.6-2.6L13.8 8.6V3.2"/>
    <path fill="currentColor" fill-opacity="0.6" d="M7.1 14.4h9.8l1.9 3.6a1.1 1.1 0 0 1-1 1.6H6.2a1.1 1.1 0 0 1-1-1.6l1.9-3.6z"/>
    <circle cx="10.8" cy="12" r="0.9" fill="currentColor"/>
    <circle cx="13.5" cy="10.6" r="0.7" fill="currentColor"/>
  `,

  // 食肉动物：雄狮徽首 (100% currentColor 镂空雕刻，深浅底皆清晰)
  predator: `
    <path fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M12 2.6l2.4 1.7 3-.3 1.3 2.7 2.5 1.7-1 2.9 1 3-2.5 1.7-1.1 2.9-2.9-.4L12 21.3l-2.7-2.8-2.9.4-1.1-2.9-2.5-1.7 1-3-1-2.9 2.5-1.7 1.3-2.7 3 .3L12 2.6z"/>
    <path fill="currentColor" fill-rule="evenodd" d="M12 6.6c2.2 0 3.9 1.2 3.9 2.9v2.9c0 2.1-1.7 4-3.9 4.6-2.2-.6-3.9-2.5-3.9-4.6V9.5c0-1.7 1.7-2.9 3.9-2.9zm-2.3 3.7a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7zm4.6 0a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7zm-3.4 3.2h2.2l-1.1 1.4-1.1-1.4z"/>
  `,

  // 食草动物：双生嫩叶
  herbivore: `
    <path fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M19.8 4.2C12.2 4.2 6.6 7.8 5.4 15.6c7.6 1 13.6-3.4 14.4-11.4z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M4.2 19.8c2.6-4.4 6.8-8.2 12.2-11.2"/>
    <path fill="currentColor" fill-opacity="0.4" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" d="M9.2 11.4C6.4 9.5 4.2 7.2 4.2 4.5c2.9.2 5.4 1.8 6.4 4.4"/>
  `,

  // 鸟类：展翅雄鹰
  bird: `
    <path fill="currentColor" d="M2.2 9.4c2.8-.6 5.6.2 7.8 2.1.4-1.4 1.1-2.4 2-2.9.9.5 1.6 1.5 2 2.9 2.2-1.9 5-2.7 7.8-2.1-1.9 1.6-3.1 3.7-4.4 5.5-1.3.2-2.6-.1-3.7-.7l1.6 4.2-3.3-1.6-3.3 1.6 1.6-4.2c-1.1.6-2.4.9-3.7.7-1.3-1.8-2.5-3.9-4.4-5.5z"/>
    <path fill="currentColor" d="M12 5.6c1 0 1.8.8 1.8 1.8l1.4.6-1.4.8h-3.6L8.8 8l1.4-.6c0-1 .8-1.8 1.8-1.8z"/>
  `,

  // 爬行动物：壁虎剪影
  reptile: `
    <path fill="currentColor" d="M12 3.2c1.5 0 2.5 1.4 2.2 2.9-.2.9-.7 1.6-.7 2.4 0 1.1.9 2.2.9 3.7 0 1.4-.7 2.7-1.4 3.6-.8 1-.9 2 .1 2.7.9.6 2.1.5 2.7-.2.5.4.5 1.1 0 1.6-1.1 1.1-3.3 1.2-4.6.1-1.4-1.2-1.5-3.2-.4-4.7-.6-.9-1.2-2-1.2-3.1 0-1.5.9-2.6.9-3.7 0-.8-.5-1.5-.7-2.4C9.5 4.6 10.5 3.2 12 3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" d="M9.8 9.2L6.6 7.8 5.4 6M14.2 9.2l3.2-1.4L18.6 6M10.1 13.8l-3.3 1.4-1.2 1.8M13.9 13.8l3.3 1.4 1.2 1.8"/>
  `,

  // 灵长类：雄健灵长剪影 (100% currentColor 负空间雕花)
  primate: `
    <path fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.5" d="M5.4 11.4a2.2 2.2 0 1 1 0-4.4M18.6 11.4a2.2 2.2 0 1 0 0-4.4"/>
    <path fill="currentColor" fill-rule="evenodd" d="M12 3.5c-4 0-6.7 2.7-6.7 6.3 0 2.5.8 4.6 2.2 6.2 1.2 1.5 2.7 2.8 4.5 2.8s3.3-1.3 4.5-2.8c1.4-1.6 2.2-3.7 2.2-6.2 0-3.6-2.7-6.3-6.7-6.3zm-2.3 5.7a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm4.6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm-4.1 4.2c.6-.7 1.3-.9 1.8-.9s1.2.2 1.8.9c.4.5.3 1.4-.3 1.9-.6.5-1.1.7-1.5.7s-.9-.2-1.5-.7c-.6-.5-.7-1.4-.3-1.9z"/>
  `,

  // 熊科：威严熊首 (100% currentColor，与 animals 兽爪明确区分)
  bear: `
    <circle cx="6.2" cy="6.6" r="2.5" fill="currentColor"/>
    <circle cx="17.8" cy="6.6" r="2.5" fill="currentColor"/>
    <path fill="currentColor" fill-rule="evenodd" d="M12 5.4c-4.5 0-7.6 3.1-7.6 7.4 0 3.7 2.8 7.6 7.6 7.6s7.6-3.9 7.6-7.6c0-4.3-3.1-7.4-7.6-7.4zm-3 4.9a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1zm6 0a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1zM12 13c-1.8 0-3.2 1.1-3.2 2.5S10.2 18 12 18s3.2-1.1 3.2-2.5S13.8 13 12 13z"/>
    <path fill="currentColor" d="M10.4 14.3h3.2L12 16.1l-1.6-1.8z"/>
  `,

  // 爱宠动物/爱宠牧场：暖心徽章
  petting: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 20.4s-7.8-4.7-7.8-10.3A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.8 3.1c0 5.6-7.8 10.3-7.8 10.3z"/>
    <circle cx="9.8" cy="10.6" r="1" fill="currentColor"/>
    <circle cx="14.2" cy="10.6" r="1" fill="currentColor"/>
    <ellipse cx="12" cy="13.4" rx="2.1" ry="1.6" fill="currentColor"/>
  `,

  // 地球/全球大洲
  globe: `
    <circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.7"/>
    <ellipse cx="12" cy="12" rx="4.4" ry="9.2" fill="none" stroke="currentColor" stroke-width="1.35"/>
    <path fill="none" stroke="currentColor" stroke-width="1.35" d="M3.2 9h17.6M3.2 15h17.6M12 2.8v18.4"/>
  `,

  // 瞭望塔 (对标概念图中央木石瞭望塔)
  tower: `
    <path fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M12 2.4L5.6 6.8h12.8L12 2.4z"/>
    <rect x="7.4" y="6.8" width="9.2" height="3.8" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M5.6 10.6h12.8M8.4 10.6L6.4 21.2M15.6 10.6l2 10.6M7.6 15.2l8.8 3.2M16.4 15.2l-8.8 3.2M4.8 21.2h14.4"/>
  `,

  // 商亭/售货亭 (对标概念图底部商业亭)
  kiosk: `
    <path fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M3.2 9.4L5.2 4.4h13.6l2 5H3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" d="M3.6 9.4a2.2 2.2 0 0 0 4.2 0 2.2 2.2 0 0 0 4.2 0 2.2 2.2 0 0 0 4.2 0 2.2 2.2 0 0 0 4.2 0"/>
    <path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" d="M5.2 11v9.4h13.6V11M4 20.4h16M8.2 15.4h7.6v5"/>
  `,

  // 观景凉亭 (对标概念图红顶八角凉亭)
  pavilion: `
    <path fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M12 3.2L3.4 9.2h17.2L12 3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M6.4 9.2v9.6M12 9.2v9.6M17.6 9.2v9.6M4.2 18.8h15.6M3 21h18"/>
  `,

  // 穹顶大鸟舍 (对标概念图玻璃生态穹顶)
  aviary: `
    <path fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M3.2 18.8a8.8 8.8 0 0 1 17.6 0H3.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.25" d="M12 10v8.8M7.6 11.2c1.2 2.2 1.8 4.8 1.8 7.6M16.4 11.2c-1.2 2.2-1.8 4.8-1.8 7.6M4.4 14.8h15.2M2.4 20.6h19.2"/>
  `,

  // 热带爬行馆
  reptile_house: `
    <path fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M3.6 19.6V11L12 4.6 20.4 11v8.6H3.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" d="M12 4.6v15M7.8 7.8v11.8M16.2 7.8v11.8M3.6 13.2h16.8M2.6 19.6h18.8"/>
  `,

  // 海洋生物：灵动跃鲸剪影 (Marine Worlds 扩展)
  sea: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M3.2 14.2c1.6-4.4 5.4-7.2 9.6-6.8 3.1.3 5.4 2.2 6.3 5.1.8-1.4 1.6-2.4 2.6-2.8-.2 2-.9 3.6-2 4.6 1.2.4 2 .9 2.3 1.5-1.5.5-3.1.3-4.6-.5-1.9 1.7-4.5 2.4-7.4 2.1-3.3-.3-5.7-1.5-6.8-3.2z"/>
    <circle cx="8.2" cy="12.2" r="1.05" fill="currentColor"/>
    <path fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" d="M9.6 5.4c-.3-1.2-1.1-2-2-2.2M11.6 5.2c.3-1.2 1.1-2 2-2.2"/>
  `,

  // 珊瑚礁：分枝礁石珊瑚 (Marine Worlds 扩展)
  reef: `
    <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 20.2v-9.6m0 4.6L7.6 11V6.6m0 4.4l-2.6-1.8m7 1.4l4.6-4.4V4.4m-4.6 4.8L9.6 4.6m2.4 10.6l4.4-2.2 2.4-2.6"/>
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M5.2 20.4c2-1.4 4.4-2 6.8-2s4.8.6 6.8 2H5.2z"/>
  `,

  // 海浪刷新标记 (Wave 机制)
  wave: `
    <path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="M2.6 11.4c2-2.6 4.4-3.8 6.8-3.4 2.2.4 3.2 2.2 1.8 3.4-.9.8-2.3.5-2.6-.5 1.9 2.4 5.4 3.2 8.2 1.6 1.7-1 3.1-2.4 4.6-4.1"/>
    <path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M2.8 16.4c2.4 1.4 4.8 1.4 7.2 0s4.8-1.4 7.2 0c1.4.8 2.8 1.1 4.2.8"/>
  `,

  // 珊瑚礁水族馆 (2格)
  aquarium_small: `
    <rect x="3" y="6.2" width="18" height="12.4" rx="2.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.7"/>
    <path fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" d="M4.2 10.4c2.4-1.2 4.8 1.2 7.2 0s4.8 1.2 8.4 0"/>
    <path fill="currentColor" d="M9.8 14.4c1.3-.9 2.7-.9 4 0-1.3.9-2.7.9-4 0zm4-.1l1.8-1.2v2.4l-1.8-1.2z"/>
  `,

  // 深海穹顶水族馆 (5格)
  aquarium_dome: `
    <path fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" d="M3 18.6a9 9 0 0 1 18 0H3z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" d="M5.2 14.4c2.2-1 4.5 1 6.8 0s4.6 1 6.8 0M12 9.6v9M2.4 20.6h19.2"/>
    <circle cx="9.2" cy="16.4" r="0.9" fill="currentColor"/>
    <circle cx="15.2" cy="12.2" r="0.8" fill="currentColor"/>
  `,

  // 魔法世界魔杖与星芒 (霍格沃茨主题)
  wand: `
    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4.2 19.8L15.4 8.6"/>
    <path fill="currentColor" d="M16.8 3.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z"/>
    <circle cx="11.2" cy="5.4" r="1" fill="currentColor"/>
    <circle cx="19.6" cy="11.6" r="1" fill="currentColor"/>
  `,

  // ==========================================================================
  // 4. 五大洲专属徽章 (替代 data.js 中的大洲 Emoji)
  // ==========================================================================

  africa: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M6.8 4.4h6.8l3.6 3.2-.6 2.8 2.2 1.2-1.8 3.6-2.4 1.6-1.4 3.8-2.8-.4-1-4.8-2.8-2.4-1.6-3.8 1.8-4.8z"/>
    <circle cx="18.2" cy="16.8" r="1.1" fill="currentColor"/>
  `,

  europe: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M3.6 9L12 3.8 20.4 9H3.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M6.4 9v8.8M10.1 9v8.8M13.9 9v8.8M17.6 9v8.8M3.6 18.2h16.8M2.8 20.4h18.4"/>
  `,

  asia: `
    <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M9.4 20.4V4.2M14.8 20.4V7.2M8.1 9.5h2.6M8.1 14.8h2.6M13.5 12.2h2.6M13.5 17h2.6"/>
    <path fill="currentColor" d="M9.4 7.4C7 6.2 5.4 5.2 4.6 3.8c2 .2 3.8 1.2 4.8 3.6zm5.4 2.4c2.2-1.2 3.8-2.2 4.6-3.6-2 .2-3.6 1.2-4.6 3.6zm-5.4 3.4c-2.2-.8-3.8-.6-5 .2 1.7.8 3.5.9 5-.2z"/>
  `,

  americas: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M5.4 4.2l5.2-1 4.2 2.8-1.4 3.4-2.8 1.2 1.2 1.8 4.4 1.6-2 4.8-2.4 2.2-1.6-4.2-1.8-2.8-2.6-2.4 1.6-3.2-2-1.6V4.2z"/>
  `,

  australia: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M4.2 12.4l3.2-4.8 4.2-1.8 3.6 1.2 2.4-2.2 2.6 4.4-.8 5.2-3.6 3.2-3.6-1.4-3.8 1.2-3.4-1.8-.8-3.2z"/>
    <circle cx="17.8" cy="19.6" r="1.2" fill="currentColor"/>
  `,

  // ==========================================================================
  // 5. 系统功能、抽屉、镜头与弹窗图标
  // ==========================================================================

  // 规则手册：典藏卷轴
  rules: `
    <path fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M6.4 4.2h12.2a2.2 2.2 0 0 1 0 4.4H17v11.2a2 2 0 0 1-2 2H5.4a2.2 2.2 0 0 1 0-4.4H7V6.4a2.2 2.2 0 0 1-.6-2.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M9.4 9.6h5.2M9.4 12.8h5.2M9.4 16h3.4"/>
  `,

  // 音效开启
  sound_on: `
    <path fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M4.2 9.4h3.6l4.8-4v13.2l-4.8-4H4.2V9.4z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M15.6 8.8a4.6 4.6 0 0 1 0 6.4M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/>
  `,

  // 音效静音
  sound_off: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M4.2 9.4h3.6l4.8-4v13.2l-4.8-4H4.2V9.4z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" d="M15.8 9.2l5 5.6M20.8 9.2l-5 5.6"/>
  `,

  // 设置：精工齿轮 (对标概念图右上角齿轮)
  settings: `
    <path fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M10.4 2.8h3.2l.6 2.3a7.1 7.1 0 0 1 1.7.7l2-1.2 2.3 2.3-1.2 2c.3.5.5 1.1.7 1.7l2.3.6v3.2l-2.3.6c-.2.6-.4 1.2-.7 1.7l1.2 2-2.3 2.3-2-1.2c-.5.3-1.1.5-1.7.7l-.6 2.3h-3.2l-.6-2.3a7.1 7.1 0 0 1-1.7-.7l-2 1.2-2.3-2.3 1.2-2a7.1 7.1 0 0 1-.7-1.7l-2.3-.6v-3.2l2.3-.6c.2-.6.4-1.2.7-1.7l-1.2-2 2.3-2.3 2 1.2c.5-.3 1.1-.5 1.7-.7l.6-2.3z"/>
    <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="1.7"/>
  `,

  // 态势面板：柱状统计图
  chart: `
    <rect x="4" y="12.6" width="3.6" height="7" rx="0.8" fill="currentColor" fill-opacity="0.45" stroke="currentColor" stroke-width="1.5"/>
    <rect x="10.2" y="8.2" width="3.6" height="11.4" rx="0.8" fill="currentColor" fill-opacity="0.7" stroke="currentColor" stroke-width="1.5"/>
    <rect x="16.4" y="4.2" width="3.6" height="15.4" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>
    <path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M2.8 20.6h18.4"/>
  `,

  // 拉近镜头
  zoom_in: `
    <circle cx="10.6" cy="10.6" r="6.6" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8"/>
    <path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M15.6 15.6l4.8 4.8M10.6 7.8v5.6M7.8 10.6h5.6"/>
  `,

  // 拉远镜头
  zoom_out: `
    <circle cx="10.6" cy="10.6" r="6.6" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8"/>
    <path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M15.6 15.6l4.8 4.8M7.8 10.6h5.6"/>
  `,

  // 镜头居中复位
  center: `
    <circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <circle cx="12" cy="12" r="1.7" fill="currentColor"/>
    <path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2"/>
  `,

  // ==========================================================================
  // 6. 扩展 UI 辅助图标 (覆盖开局、终局、协会、日志与交互按钮，实现全站零 Emoji)
  // ==========================================================================

  // 终局奖杯
  trophy: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M7 3.6h10v5.6a5 5 0 0 1-10 0V3.6z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" d="M7 5.2H4.2a2.6 2.6 0 0 0 2.8 4.8M17 5.2h2.8a2.6 2.6 0 0 1-2.8 4.8M12 14.2v4.4M8.2 20.6h7.6M9.4 18.6h5.2"/>
  `,

  // 合作大学
  university: `
    <path fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 4.2L2.6 9.2 12 14.2l9.4-5L12 4.2z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" d="M6.4 11.4v5.2c0 1.4 2.5 2.8 5.6 2.8s5.6-1.4 5.6-2.8v-5.2M20.4 9.8v6"/>
  `,

  // 终局触发烈焰
  flame: `
    <path fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12.6 2.6c.4 3.4-2.2 5-2.2 7.6 0 1.1.7 2 1.7 2.2.8-1.1 1.1-2.2 1.1-3.4 2.8 1.6 4.8 4.2 4.8 7.1a6 6 0 0 1-12 0c0-4.2 3-7.3 6.6-13.5z"/>
  `,

  // 行动滑轨/充能闪电
  bolt: `
    <path fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M13.4 2.6L5.2 13.2h6l-1.2 8.2 8.8-10.8h-6l.6-8z"/>
  `,

  // 编年日志羽笔
  quill: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M19.8 3.6c-5.4.4-10.2 3.8-12.4 9.2l-2.6 6.8 6.8-2.6c5.4-2.2 8.8-7 9.2-12.4l-1-1z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M4.8 19.6l9.6-9.6M10.2 10.6h3.6"/>
  `,

  // 地图/自由观赏
  map: `
    <path fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M3.2 5.8l5.6-2.2 6.4 2.4 5.6-2.2v14.4l-5.6 2.2-6.4-2.4-5.6 2.2V5.8z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.5" d="M8.8 3.6v14.4M15.2 6v14.4"/>
  `,

  // 旋转建筑
  rotate: `
    <path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="M19.4 12a7.4 7.4 0 1 1-2.1-5.2L19.6 9"/>
    <path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" d="M19.6 4.4V9H15"/>
  `,

  // 锁定 (需II级)
  lock: `
    <rect x="5" y="10.6" width="14" height="9.8" rx="2" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7"/>
    <path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M8.2 10.6V7.8a3.8 3.8 0 0 1 7.6 0v2.8"/>
    <circle cx="12" cy="15.4" r="1.3" fill="currentColor"/>
  `,

  // 勾选确认
  check: `
    <path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M4.6 12.4l4.8 4.8 10-10"/>
  `,

  // 关闭叉号
  close: `
    <path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>
  `,

  // 警示
  warn: `
    <path fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 3.2L2.6 19.8h18.8L12 3.2z"/>
    <path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M12 9.2v5"/>
    <circle cx="12" cy="17.1" r="1.1" fill="currentColor"/>
  `,

  // AI 园长徽章 (黄铜自动机)
  ai: `
    <rect x="5" y="6.8" width="14" height="11.6" rx="2.4" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.7"/>
    <path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 3.4v3.4M2.8 11.4v2.4M21.2 11.4v2.4M9 15.2h6"/>
    <circle cx="9.2" cy="11.6" r="1.2" fill="currentColor"/>
    <circle cx="14.8" cy="11.6" r="1.2" fill="currentColor"/>
  `,

  // 人类园长徽章 (王冠/馆长)
  player: `
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M3.6 17.8L5.2 7.6l4.4 4.2L12 5.6l2.4 6.2 4.4-4.2 1.6 10.2H3.6z"/>
    <path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4.4 20.4h15.2"/>
  `,

  // 菜单三杠 (对标概念图最右上角菜单按钮)
  menu: `
    <path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 6.5h16M4 12h16M4 17.5h16"/>
  `,

  // 市场牌架开关
  river: `
    <rect x="3" y="5.2" width="5" height="13.6" rx="1" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.5"/>
    <rect x="9.5" y="5.2" width="5" height="13.6" rx="1" fill="currentColor" fill-opacity="0.55" stroke="currentColor" stroke-width="1.5"/>
    <rect x="16" y="5.2" width="5" height="13.6" rx="1" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5"/>
  `,

  // 箭头 (用于保护项目层级 5 -> 5🛡️ 等)
  arrow_right: `
    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4.5 12h14.5M14 7l5 5-5 5"/>
  `,

  // ==========================================================================
  // 7. 行动卡正/负面标记图标 (v3.3.9 双重 ×2 / 缠绕 -2 / 毒液 -2金)
  // ==========================================================================

  // 双重行动 (Multiplier ×2)：双层魔纹双V徽章
  multiplier: `
    <polygon points="12,2.2 21,12 12,21.8 3,12" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
    <path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M7.2 10.6L12 5.8l4.8 4.8M7.2 16.4L12 11.6l4.8 4.8"/>
    <circle cx="12" cy="18.2" r="1.15" fill="currentColor"/>
  `,

  // 缠绕 (Constriction -2)：盘绕巨蟒/荆棘束缚环
  constriction: `
    <circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity="0.16"/>
    <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3.6a8.4 8.4 0 1 1-7.4 4.5"/>
    <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M6.4 13.8a5.8 5.8 0 1 0 5.6-7.4c-2.6 0-4.4 1.8-4.4 4 0 1.8 1.4 3.2 3.2 3.2 1.4 0 2.4-.9 2.4-2.1"/>
    <path fill="currentColor" d="M4.2 5.4l3.5.6-1.9 3-1.6-3.6zM18.8 6.4l2.1-1.3-.6 2.4-1.5-1.1zm-1.4 12.6l2.3.7-1.9 1.5-.4-2.2z"/>
  `,

  // 毒液 (Venom -2金)：双毒牙与炼金毒液滴
  venom: `
    <path fill="currentColor" d="M5.2 3.2h4.2L7.3 10.4 5.2 3.2zm9.4 0h4.2l-2.1 7.2-2.1-7.2z"/>
    <path fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" d="M12 9.4s-4.8 5-4.8 8a4.8 4.8 0 0 0 9.6 0c0-3-4.8-8-4.8-8z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" d="M9.9 17.6a2.1 2.1 0 0 0 2.1 2.1"/>
  `,

  // ==========================================================================
  // 8. 原版全机制扩展图标 (v3.4.0 顺手牵羊 / 催眠 / 群居合住 / 洄游追踪)
  // ==========================================================================

  // 顺手牵羊 (Pilfering)：灵巧窃牌爪与金币
  pilfering: `
    <rect x="3.2" y="4.2" width="9.4" height="12.6" rx="1.6" transform="rotate(-10 7.9 10.5)" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="17.2" cy="7.6" r="3.4" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.55"/>
    <path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M9.2 18.8l3.6-3.8c.9-.9 2.3-.9 3.2 0l1.6 1.6 3.2-2.2M13 11.4l2.2 2.2"/>
    <circle cx="17.2" cy="7.6" r="1.05" fill="currentColor"/>
  `,

  // 催眠 (Hypnosis)：同心螺旋催眠瞳孔
  hypnosis: `
    <path fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" d="M2.2 12c2.5-4.2 6-6.4 9.8-6.4s7.3 2.2 9.8 6.4c-2.5 4.2-6 6.4-9.8 6.4s-7.3-2.2-9.8-6.4z"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 8.2a3.8 3.8 0 1 1-3.5 5.2 2.5 2.5 0 1 1 3.7-2.8 1.2 1.2 0 1 1-1.3 1.4"/>
  `,

  // 群居合住 (Flock)：双生兽群合住生境弧
  flock: `
    <path fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" d="M4.2 18.4c1.6 2 4.5 3.1 7.8 3.1s6.2-1.1 7.8-3.1"/>
    <path fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" d="M8.4 4.8c-2 1.2-3.4 3.6-3.4 6.6 0 2.6 1.5 4.2 3.4 4.2V4.8z"/>
    <path fill="currentColor" fill-opacity="0.6" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" d="M10.4 4.8v10.8c1.9 0 3.4-1.6 3.4-4.2 0-3-1.4-5.4-3.4-6.6z"/>
    <path fill="currentColor" fill-opacity="0.34" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M15.8 7.8c1.6 1 2.8 3 2.8 5.4 0 2.1-1.2 3.4-2.8 3.4V7.8z"/>
  `,

  // 洄游信标/追踪标记 (Mark)：声呐追踪准星与水波
  mark: `
    <circle cx="12" cy="11.2" r="6.4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.7"/>
    <circle cx="12" cy="11.2" r="2.2" fill="currentColor"/>
    <path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M12 2.4v2.6M12 17.4v2.2M3.2 11.2h2.6M18.2 11.2h2.6"/>
    <path fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" d="M5.4 20.6c2.2 1.2 4.4 1.2 6.6 0s4.4-1.2 6.6 0"/>
  `
};

// 兼容别名映射 (让业务代码可直接传入建筑 type / 大洲 / 标签 / 奖励键名)
export const ICON_ALIASES = {
  petting_zoo: 'petting',
  enc_1: 'hex',
  enc_2: 'hex',
  enc_3: 'hex',
  enc_4: 'hex',
  enc_5: 'hex',
  project: 'conservation',
  shield: 'conservation',
  ticket: 'appeal',
  money: 'coin',
  coins: 'coin',
  break: 'coffee',
  star: 'reputation',
  x: 'xtoken',
  market: 'river',
  log: 'quill',
  gear: 'settings',
  aquarium: 'aquarium_dome',
  marine: 'sea',
  coral: 'reef',
  magic: 'wand',
  wizarding: 'wand',
  mult: 'multiplier',
  constrict: 'constriction',
  poison: 'venom',
  pilfer: 'pilfering',
  hypnotize: 'hypnosis',
  herd: 'flock',
  beacon: 'mark',
  breeding_program: 'flock'
};

/**
 * 推荐的哑光鎏金/翡翠主题色板 (供 JS/Canvas 与 CSS 变量同步参考)
 */
export const ICON_PALETTE = {
  gold: '#d8b45c',
  goldBright: '#f0d484',
  emerald: '#34b882',
  azure: '#5aa7d8',
  crimson: '#d45546',
  ivory: '#e8dfc9',
  bronze: '#b88f4c',
  obsidian: '#121c24'
};

/**
 * 解析图标键名并返回内部 SVG 图元字符串
 * @param {string} name 图标键名或别名
 * @returns {string}
 */
export function resolveIconBody(name) {
  if (!name) return ICONS.hex;
  const key = ICONS[name] ? name : (ICON_ALIASES[name] || 'hex');
  return ICONS[key] || ICONS.hex;
}

/**
 * 渲染纯内联哑光鎏金 SVG 图标
 * @param {string} name 图标键名 (支持 ICONS 与 ICON_ALIASES 全部键名)
 * @param {string} [className=''] 附加 CSS 类名
 * @param {number|string|null} [size=null] 可选尺寸（数字默认 px，字符串如 '1.2em'，省略则默认 1em）
 * @returns {string} 内联 <svg> HTML 字符串
 */
export function svgIcon(name, className = '', size = null) {
  const canonical = ICONS[name] ? name : (ICON_ALIASES[name] || 'hex');
  const body = ICONS[canonical];
  const cls = className ? `ark-svg-icon icon-${canonical} ${className}` : `ark-svg-icon icon-${canonical}`;
  const dimAttr = size !== null && size !== undefined
    ? (typeof size === 'number' ? `width="${size}" height="${size}"` : `width="${size}" height="${size}"`)
    : 'width="1em" height="1em"';
  return `<svg class="${cls}" viewBox="0 0 24 24" ${dimAttr} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/**
 * 根据 data.js 中的生态标识/大洲/行动/建筑 ID 快捷返回对应 SVG 图标
 * @param {string} id 如 'predator' | 'africa' | 'build' | 'kiosk' | 'science'
 * @param {string} [className='']
 * @param {number|string|null} [size=null]
 * @returns {string}
 */
export function tagIcon(id, className = '', size = null) {
  return svgIcon(id, className, size);
}

/**
 * 生成可被 Canvas drawImage() 直接加载的 Data URL (供 2.5D 棋盘 mapRenderer.js 复用)
 * @param {string} name 图标键名
 * @param {string} [color='#d8b45c'] 渲染颜色 (默认哑光鎏金)
 * @param {number} [size=48] 栅格化基准尺寸
 * @returns {string} data:image/svg+xml URL
 */
export function getIconDataUrl(name, color = ICON_PALETTE.gold, size = 48) {
  const body = resolveIconBody(name).replace(/\s+/g, ' ').trim();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" style="color:${color}" fill="none">${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

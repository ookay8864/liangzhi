'use strict';

const MODEL = 'qwen-image-3.0-pro';
const IMAGE_SIZE = '1024*1024';
const IMAGE_PRICE_FEN = 25;
const MAX_IMAGE_BUDGET_FEN = 900;
const MAX_IMAGE_CALLS = Math.floor(MAX_IMAGE_BUDGET_FEN / IMAGE_PRICE_FEN);

const detailPatterns = {
  zh: [
    /紅|红|橙|黃|黄|綠|绿|藍|蓝|紫|粉|黑|白|灰|棕|金色|銀|银|彩色/,
    /大|小|高|矮|長|长|短|胖|瘦|巨大|迷你/,
    /長毛|长毛|短毛|卷毛|直毛|斑點|斑点|條紋|条纹|尾巴|翅膀|角|耳朵|毛茸茸/,
    /開心|开心|快樂|快乐|傷心|伤心|生氣|生气|害怕|可愛|可爱|溫柔|温柔|好奇|微笑|笑/,
    /跑|跳|飛|飞|坐|躺|看|追|玩|走|游泳|爬|唱歌|揮手|挥手/,
    /森林|海邊|海边|山上|公園|公园|房間|房间|天空|草地|花園|花园|城市|樹林|树林|沙灘|沙滩|海底|教室|街道|屋頂|屋顶|月球/,
    /晴|雨|下雪|雪|晚上|早上|傍晚|日出|日落|春天|冬天|夜晚|陽光|阳光|天氣|天气/,
    /風格|风格|卡通|水彩|漫畫|漫画|照片|寫實|写实|夢幻|梦幻|像素|黏土|粘土|剪紙|剪纸|油畫|油画/
  ],
  en: [
    /\b(red|orange|yellow|green|blue|purple|pink|black|white|gray|grey|brown|gold|colorful)\b/i,
    /\b(big|small|tiny|huge|tall|short|long|wide|round|thin|fat)\b/i,
    /\b(fur|fluffy|hair|spotted|striped|feathers|wings|tail|ears|horns|scales)\b/i,
    /\b(happy|sad|angry|scared|curious|gentle|smiling|sleepy|brave)\b/i,
    /\b(running|run|jumping|jump|flying|fly|sitting|sit|playing|play|chasing|swimming|waving|walking)\b/i,
    /\b(forest|beach|mountain|park|room|sky|garden|city|woods|desert|ocean|lake|classroom|street|rooftop|space|moon|field|island|river|waterfall)\b/i,
    /\b(sunny|rainy|snowy|rain|snow|night|morning|evening|sunset|sunrise|spring|winter|summer|autumn|windy)\b/i,
    /\b(cartoon|watercolor|watercolour|comic|photo|realistic|dreamy|pixel|style|painting)\b/i
  ]
};

function isDetailed(text, language) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const enoughWords = language === 'en' ? words.length >= 12 : cjk >= 12;
  const details = detailPatterns[language].filter(pattern => pattern.test(text)).length;
  return enoughWords && details >= 3;
}

function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { prompt, language, kind } = input;
  if (typeof prompt !== 'string' || prompt.length > 1200 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(prompt)) return null;
  const text = prompt.trim();
  if (!text || !['zh', 'en'].includes(language) || !['picture', 'pal'].includes(kind)) return null;
  if (language === 'zh' ? !/[\u3400-\u9fff]/.test(text) : !/[a-z]/i.test(text)) return null;
  if (!isDetailed(text, language)) return null;
  return { prompt: text, language, kind };
}

function buildRequest(input) {
  const kindText = input.language === 'en'
    ? (input.kind === 'pal'
      ? 'Create one simple, friendly animal or imaginary companion as the single main subject, centered in the picture.'
      : 'Create the scene described by the child, with a clear main subject and a simple background.')
    : (input.kind === 'pal'
      ? '畫面中央是一個簡單、友善的動物或想像小夥伴，讓牠成為唯一主角。'
      : '畫出孩子描述的場景，主角清楚，背景簡單。');
  const style = input.language === 'en'
    ? 'A charming kindergarten child’s crayon drawing, like a picture-book illustration made by a young child. Cute simple shapes, thick slightly uneven hand-drawn outlines, visible wax-crayon texture, imperfect coloring with a few natural gaps, warm cheerful colors, clear composition, simple background. Keep it gentle and suitable for children.'
    : '幼兒園孩子蠟筆手繪的圖畫書插畫，像小朋友自己畫出來的作品。造型簡單可愛，粗而略不均勻的手繪線條，明顯的蠟筆紋理，塗色有自然的不規則筆觸和少量留白，色彩溫暖明亮，構圖清楚、背景簡單。內容溫和，適合孩子。';
  const ideaLabel = input.language === 'en' ? 'Child’s picture idea:' : '孩子想畫的內容：';
  const negative = 'photorealistic, realistic, 3D render, CGI, glossy, highly polished, professional digital painting, anime, text, letters, watermark, signature, gore, injury, weapon, nudity, sexual content';
  const styleGuard = input.language === 'en'
    ? 'Keep the same childlike crayon style throughout; do not make it photorealistic or 3D.'
    : '整張圖都保持孩子蠟筆手繪風格，不要變成照片寫實或 3D。';
  return {
    model: MODEL,
    prompt: `${style} ${kindText} ${ideaLabel} ${input.prompt} ${styleGuard}`,
    negative_prompt: negative,
    size: IMAGE_SIZE,
    n: 1
  };
}

function extractImageUrl(payload) {
  const value = payload && payload.data && payload.data[0] && payload.data[0].url;
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

module.exports = { MODEL, IMAGE_SIZE, IMAGE_PRICE_FEN, MAX_IMAGE_BUDGET_FEN, MAX_IMAGE_CALLS, validateInput, buildRequest, extractImageUrl };

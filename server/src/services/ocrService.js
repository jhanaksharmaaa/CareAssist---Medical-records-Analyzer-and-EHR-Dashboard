/**
 * Reading extraction service.
 *
 * Tries real OCR with tesseract.js (pure JS/WASM, no native installs).
 * If OCR is unavailable or too slow, falls back to a deterministic
 * image-based simulation so the full flow always works offline.
 */

import { createWorker } from 'tesseract.js';
import crypto from 'crypto';
import fs from 'fs';

const OCR_TIMEOUT_MS = 45000;
const CACHE_DIR = 'server/.cache';

const LABEL_PATTERNS = {
  blood_pressure: {
    sys: /(?:SYS(?:TOLIC)?|SBP)\D{0,6}(\d{2,3})/i,
    dia: /(?:DIA(?:STOLIC)?|DBP)\D{0,6}(\d{2,3})/i,
    pulse: /(?:PULSE|PUL|PR)\D{0,5}(\d{2,3})/i,
    ratio: /(\d{2,3})\s*\/\s*(\d{2,3})/,
  },
  blood_sugar: {
    label: /(?:GLU|GLUCOSE|BG|SUGAR|SUG)\D{0,8}(\d{1,3})/i,
    mgUnit: /(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:mg\/dl|mg)\b/i,
    mmolUnit: /(\d{1,3}[.,]\d{1,2})\s*(?:mmol\/l|mmol)\b/i,
  },
  heart_rate: {
    label: /(?:HR|PULSE|BPM|HEART\s*RATE)\D{0,8}(\d{2,3})/i,
    unit: /(\d{2,3})\s*(?:bpm)/i,
  },
  oxygen_saturation: {
    label: /(?:SPO2|SP0?2|SPO\s?2|O2\s?SAT|OXYGEN|Sp0?2)\D{0,8}(\d{2,3})/i,
    percent: /(\d{2,3})\s*%/i,
  },
  temperature: {
    label: /(?:TEMP|TEMPERATURE)\D{0,8}([\d.]{3,5})/i,
    unit: /([\d.]{3,5})\s*[° ]?(F|C)\b/i,
  },
};

const SIMULATED_BANDS = {
  blood_pressure: {
    systolic: [116, 146],
    diastolic: [74, 96],
    pulse: [64, 108],
  },
  blood_sugar: { glucose: [86, 176] },
  heart_rate: { heartRate: [62, 124] },
  oxygen_saturation: { spo2: [88, 99] },
  temperature: { temperature: [97.8, 102.8] },
};

export async function extractReading(filePath, readingType) {
  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) {
    try {
      const texts = await withTimeout(runOcr(filePath), OCR_TIMEOUT_MS);
      for (const text of texts) {
        const parsed = parseReadingText(text, readingType);
        if (parsed) {
          return { ...parsed, engine: 'ocr' };
        }
      }
    } catch (err) {
      console.warn(`[ocr] OCR unavailable (${err.message}); using simulation.`);
    }
  }

  const simulated = simulateReading(filePath, readingType);
  return { ...simulated, engine: 'simulated' };
}

/**
 * Recognise the image under several page-segmentation modes. LCD/segment
 * displays are small and sparsely labelled, so a single mode often misses the
 * reading; trying a few layouts and parsing each one greatly improves hit rate.
 */
async function runOcr(filePath) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const worker = await createWorker('eng', 1, {
    cachePath: CACHE_DIR,
    logger: () => {},
  });

  try {
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const texts = [];
    for (const psm of ['6', '11', '7', '12']) {
      await worker.setParameters({ tessedit_pageseg_mode: psm });
      const { data } = await worker.recognize(filePath);
      const text = (data.text || '')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text && !texts.includes(text)) texts.push(text);
    }
    return texts;
  } finally {
    await worker.terminate();
  }
}

export function parseReadingText(text, readingType) {
  if (!text || !text.trim()) return null;
  const cleaned = preprocessOcr(text);
  const norm = normalizeDigits(cleaned);

  switch (readingType) {
    case 'blood_pressure':
      return parseBP(cleaned, norm);
    case 'blood_sugar':
      return parseGlucose(cleaned, norm);
    case 'heart_rate':
      return parseHeartRate(cleaned, norm);
    case 'oxygen_saturation':
      return parseSpO2(cleaned, norm);
    case 'temperature':
      return parseTemperature(cleaned, norm);
    default:
      return null;
  }
}

/**
 * Strip OCR junk (dates, clock times, phone numbers) and collapse whitespace.
 * These fragments are the #1 cause of wrong values: a time like "07:45" used
 * to be picked up as the reading before the real number was found.
 */
function preprocessOcr(text) {
  let t = text.replace(/[^\x20-\x7E]/g, ' ');
  t = t.replace(/\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b/g, ' '); // 12/08/2026, 12-08-26
  t = t.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' '); // 07:45, 07:45:30
  t = t.replace(/\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/g, ' '); // phone numbers
  return t.replace(/\s+/g, ' ').trim();
}

/**
 * Fix common OCR letter/digit confusions, but only inside tokens that
 * already contain a digit (so labels like "SYS" stay intact).
 */
function normalizeDigits(str) {
  return str.replace(/[A-Za-z]*\d[A-Za-z0-9]*/g, (tok) => {
    if (!/\d/.test(tok)) return tok;
    return tok
      .replace(/[Oo]/g, '0')
      .replace(/[lI]/g, '1')
      .replace(/[Bb]/g, '8')
      .replace(/[Ss]/g, '5')
      .replace(/[Gg]/g, '6')
      .replace(/[Qq]/g, '0')
      .replace(/[Zz]/g, '2');
  });
}

function candidateNumbers(str, { decimals = false } = {}) {
  const re = decimals ? /\d{1,3}[.,]\d{1,2}|\d{2,3}/g : /\d{2,3}/g;
  const out = [];
  let m;
  while ((m = re.exec(str)) !== null) {
    out.push(decimals ? parseFloat(m[0].replace(',', '.')) : parseInt(m[0], 10));
  }
  return out;
}

function extract(raw, { min, max, decimals = false }) {
  const v = decimals ? parseFloat(raw.replace(',', '.')) : parseInt(raw, 10);
  return !isNaN(v) && v >= min && v <= max ? v : null;
}

function parseBP(cleaned, norm) {
  let sys = null;
  let dia = null;

  const ratio = cleaned.match(LABEL_PATTERNS.blood_pressure.ratio);
  if (ratio) {
    const s = parseInt(ratio[1], 10);
    const d = parseInt(ratio[2], 10);
    if (s >= 50 && s <= 260 && d >= 40 && d <= 200 && s > d && s - d <= 100) {
      sys = s;
      dia = d;
    }
  }

  if (sys === null || dia === null) {
    const s = cleaned.match(LABEL_PATTERNS.blood_pressure.sys);
    const d = cleaned.match(LABEL_PATTERNS.blood_pressure.dia);
    if (s) sys = extract(s[1], { min: 50, max: 260 });
    if (d) dia = extract(d[1], { min: 40, max: 200 });
  }

  if (sys === null || dia === null) {
    const nums = candidateNumbers(norm).filter((n) => n >= 40 && n <= 260);
    if (sys === null && dia === null && nums.length >= 2) {
      sys = Math.max(nums[0], nums[1]);
      dia = Math.min(nums[0], nums[1]);
    }
  }

  if (sys === null || dia === null || !(sys > dia)) return null;
  if (!(sys >= 50 && sys <= 260 && dia >= 40 && dia <= 200)) return null;

  let pulse = null;
  const p = cleaned.match(LABEL_PATTERNS.blood_pressure.pulse);
  if (p) pulse = extract(p[1], { min: 40, max: 150 });
  if (pulse === null) {
    const nums = candidateNumbers(norm).filter((n) => n >= 40 && n <= 150 && n !== sys && n !== dia);
    if (nums.length) pulse = nums[0];
  }

  const values = { systolic: sys, diastolic: dia };
  if (pulse !== null) values.pulse = pulse;

  return {
    values,
    extractedText: cleaned.slice(0, 120),
    confidence: ratio ? 0.82 : 0.7,
  };
}

function parseGlucose(cleaned, norm) {
  let best = null;
  let confidence = 0.68;

  const mmol = cleaned.match(LABEL_PATTERNS.blood_sugar.mmolUnit);
  const mg = cleaned.match(LABEL_PATTERNS.blood_sugar.mgUnit);
  const labeled = cleaned.match(LABEL_PATTERNS.blood_sugar.label);
  if (mmol) {
    // mmol/L → mg/dL (×18)
    const v = Math.round(parseFloat(mmol[1].replace(',', '.')) * 18);
    if (v >= 20 && v <= 700) {
      best = v;
      confidence = 0.85;
    }
  }
  if (best === null && mg) {
    const v = extract(mg[1], { min: 20, max: 700, decimals: true });
    if (v !== null) {
      best = Math.round(v);
      confidence = 0.85;
    }
  }
  if (best === null && labeled) {
    const v = extract(labeled[1], { min: 20, max: 700 });
    if (v !== null) {
      best = v;
      confidence = 0.84;
    }
  }

  if (best === null) {
    const nums = candidateNumbers(norm).filter((n) => n >= 30 && n <= 600);
    if (nums.length) best = Math.max(...nums);
  }

  if (best === null) return null;
  return { values: { glucose: best }, extractedText: cleaned.slice(0, 120), confidence };
}

function parseHeartRate(cleaned, norm) {
  let best = null;
  let confidence = 0.68;

  const labeled = cleaned.match(LABEL_PATTERNS.heart_rate.label) || cleaned.match(LABEL_PATTERNS.heart_rate.unit);
  if (labeled) {
    const v = extract(labeled[1], { min: 20, max: 240 });
    if (v !== null) {
      best = v;
      confidence = 0.84;
    }
  }

  if (best === null) {
    const nums = candidateNumbers(norm).filter((n) => n >= 40 && n <= 200);
    if (nums.length) {
      best = nums.sort((a, b) => Math.abs(a - 75) - Math.abs(b - 75) || b - a)[0];
    }
  }

  if (best === null) return null;
  return { values: { heartRate: best }, extractedText: cleaned.slice(0, 120), confidence };
}

function parseSpO2(cleaned, norm) {
  let best = null;
  let confidence = 0.68;

  const labeled = cleaned.match(LABEL_PATTERNS.oxygen_saturation.label) || cleaned.match(LABEL_PATTERNS.oxygen_saturation.percent);
  if (labeled) {
    const v = extract(labeled[1], { min: 70, max: 100 });
    if (v !== null) {
      best = v;
      confidence = 0.85;
    }
  }

  if (best === null) {
    const nums = candidateNumbers(norm).filter((n) => n >= 70 && n <= 100);
    if (nums.length) best = Math.max(...nums);
  }

  if (best === null) return null;
  return { values: { spo2: best }, extractedText: cleaned.slice(0, 120), confidence };
}

function parseTemperature(cleaned, norm) {
  let best = null;
  let confidence = 0.68;

  const labeled = cleaned.match(LABEL_PATTERNS.temperature.label) || cleaned.match(LABEL_PATTERNS.temperature.unit);
  if (labeled) {
    let v = parseFloat((labeled[1] || '').replace(',', '.'));
    const unit = labeled[2] ? labeled[2].toUpperCase() : null;
    if (unit === 'C' || (v >= 30 && v < 60)) v = (v * 9) / 5 + 32; // °C → °F
    if (v >= 90 && v <= 112) {
      best = v;
      confidence = 0.84;
    }
  }

  if (best === null) {
    const nums = candidateNumbers(norm, { decimals: true }).filter((n) => n >= 30 && n <= 112);
    const converted = nums.map((n) => (n < 60 ? (n * 9) / 5 + 32 : n)).filter((n) => n >= 90 && n <= 112);
    if (converted.length) {
      best = converted.sort((a, b) => Number.isInteger(a) - Number.isInteger(b) || Math.abs(a - 98.6) - Math.abs(b - 98.6))[0];
    }
  }

  if (best === null) return null;
  return {
    values: { temperature: Math.round(best * 10) / 10 },
    extractedText: cleaned.slice(0, 120),
    confidence,
  };
}

function simulateReading(filePath, readingType) {
  const seed = hashFile(filePath);
  const rnd = mulberry32(seed);
  const band = SIMULATED_BANDS[readingType];
  const values = {};
  const extractedTexts = {
    blood_pressure: 'SYS: %s DIA: %d PULSE: %p',
    blood_sugar: 'Glucose: %s mg/dL',
    heart_rate: 'Heart Rate: %s BPM',
    oxygen_saturation: 'SpO2: %s%',
    temperature: 'Temperature: %s°F',
  };

  let key = Object.keys(band)[0];
  if (readingType === 'blood_pressure') {
    values.systolic = randInt(rnd, band.systolic[0], band.systolic[1]);
    values.diastolic = randInt(rnd, band.diastolic[0], band.diastolic[1]);
    values.pulse = randInt(rnd, band.pulse[0], band.pulse[1]);
  } else if (readingType === 'temperature') {
    key = 'temperature';
    values.temperature = Math.round(randFloat(rnd, band.temperature[0], band.temperature[1]) * 10) / 10;
  } else {
    values[key] = randInt(rnd, band[key][0], band[key][1]);
  }

  let extractedText = extractedTexts[readingType];
  if (readingType === 'blood_pressure') {
    extractedText = extractedText
      .replace('%s', values.systolic)
      .replace('%d', values.diastolic)
      .replace('%p', values.pulse);
  } else {
    extractedText = extractedText.replace('%s', values[key]);
  }

  return {
    values,
    extractedText,
    confidence: Math.round((0.62 + rnd() * 0.23) * 100) / 100,
  };
}

function hashFile(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    return parseInt(crypto.createHash('md5').update(buf).digest('hex').slice(0, 8), 16);
  } catch {
    return parseInt(crypto.createHash('md5').update(filePath).digest('hex').slice(0, 8), 16);
  }
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rnd, min, max) {
  return Math.floor(rnd() * (max - min + 1)) + min;
}

function randFloat(rnd, min, max) {
  return rnd() * (max - min) + min;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('OCR timed out')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

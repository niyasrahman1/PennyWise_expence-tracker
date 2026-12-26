const CATEGORY_KEYWORDS = {
  Food: [
    'biriyani', 'biryani', 'mandi', 'porotta', 'parotta', 'dosa', 'idli', 'tea', 'coffee',
    'chai', 'restaurant', 'cafe', 'hotel', 'food', 'lunch', 'dinner', 'breakfast', 'pizza',
    'burger', 'chicken', 'mutton', 'beef', 'fish', 'rice', 'meals', 'juice', 'bakery',
    'snack', 'swiggy', 'zomato', 'grocery', 'supermarket', 'milk', 'bread', 'egg', 'fruit',
    'vegetable', 'water', 'drink', 'shawarma', 'noodles', 'fried rice', 'paneer', 'curry',
  ],
  Travel: [
    'uber', 'ola', 'rapido', 'auto', 'taxi', 'cab', 'bus', 'train', 'metro', 'flight',
    'petrol', 'diesel', 'fuel', 'gas', 'parking', 'toll', 'ticket', 'fare', 'travel', 'trip',
  ],
  Shopping: [
    'amazon', 'flipkart', 'myntra', 'ajio', 'mall', 'store', 'shop', 'shirt', 'pant',
    'shoe', 'dress', 'cloth', 'bag', 'watch', 'electronics', 'mobile', 'phone', 'laptop',
  ],
  Bills: [
    'electricity', 'kseb', 'water bill', 'recharge', 'broadband', 'wifi', 'internet',
    'airtel', 'jio', 'vi', 'bsnl', 'gas bill', 'utility', 'bill', 'invoice', 'tax', 'gst',
  ],
  Health: [
    'pharmacy', 'medical', 'medicine', 'hospital', 'clinic', 'doctor', 'lab', 'scan',
    'tablet', 'capsule', 'health', 'dental', 'apollo', 'medplus',
  ],
  Entertainment: [
    'movie', 'cinema', 'theatre', 'netflix', 'prime', 'hotstar', 'spotify', 'game',
    'bookmyshow', 'ticket', 'concert', 'show', 'fun', 'park',
  ],
  Education: [
    'book', 'stationery', 'pen', 'notebook', 'course', 'tuition', 'college', 'school',
    'fee', 'exam', 'udemy', 'coursera',
  ],
  Rent: [
    'rent', 'lease', 'hostel', 'pg', 'room', 'apartment', 'maintenance', 'flat',
  ],
};

function detectCategory(text) {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      return category;
    }
  }
  return 'Other';
}

function parseBillText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return null;
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Look for explicit total lines first
  let totalAmount = null;
  const totalRegex = /(?:grand\s*total|net\s*total|total\s*amount|amount\s*due|payable|total)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i;

  for (const line of [...lines].reverse()) {
    const match = line.match(totalRegex);
    if (match) {
      const value = Number.parseFloat(match[1].replace(/,/g, ''));
      if (Number.isFinite(value) && value > 0) {
        totalAmount = value;
        break;
      }
    }
  }

  // Extract individual item lines like "Biriyani 100" or "Chicken Biriyani - ₹150.00"
  const itemRegex = /^([a-zA-Z][a-zA-Z\s&/()-]{1,50}?)\s*[-:]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*$/i;
  const ignoreWords = /(?:total|sub\s*total|tax|gst|cgst|sgst|discount|round|change|cash|card|upi|date|time|bill|invoice|receipt|phone|tel|mob|qty|item|amount|price|rate)/i;

  const items = [];
  for (const line of lines) {
    const match = line.match(itemRegex);
    if (match) {
      const name = match[1].trim();
      const amount = Number.parseFloat(match[2].replace(/,/g, ''));
      if (!ignoreWords.test(name) && Number.isFinite(amount) && amount > 0 && amount < 1000000) {
        items.push({ name, amount });
      }
    }
  }

  // Fallback: find the largest plausible currency number in the bill
  if (totalAmount === null) {
    if (items.length > 0) {
      totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    } else {
      const allNumbers = [...text.matchAll(/(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi)]
        .map((m) => Number.parseFloat(m[1].replace(/,/g, '')))
        .filter((n) => Number.isFinite(n) && n > 0 && n < 1000000);
      if (allNumbers.length > 0) {
        totalAmount = Math.max(...allNumbers);
      }
    }
  }

  if (!totalAmount || totalAmount <= 0) {
    return null;
  }

  const primaryItem = items.length > 0 ? items.map((item) => item.name).join(', ') : lines[0] || 'Scanned bill';
  const note = primaryItem.slice(0, 240);
  const category = detectCategory(text);
  const amountPaise = Math.round(totalAmount * 100);

  return {
    type: 'expense',
    category,
    amountPaise,
    note,
    items,
  };
}

module.exports = { parseBillText, detectCategory };

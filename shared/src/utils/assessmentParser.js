function splitCsvRow(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeCsvHeader(header) {
  return String(header || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function resolveCorrectIndex(raw, options) {
  const val = String(raw || '').trim();
  if (!val) return -1;

  const stripped = val.replace(/^option\s+/i, '').trim();
  const upper = stripped.toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(upper)) {
    const idx = upper.charCodeAt(0) - 65;
    return idx < options.length ? idx : -1;
  }

  const num = Number.parseInt(stripped, 10);
  if (!Number.isNaN(num) && String(num) === stripped) {
    if (num >= 1 && num <= options.length) return num - 1;
    if (num === 0 && options.length > 0) return 0;
  }

  const textIdx = options.findIndex((opt) => opt.toLowerCase() === val.toLowerCase());
  return textIdx;
}

export function parseAssessmentCsv(csvText) {
  const errors = [];
  const questions = [];

  if (typeof csvText !== 'string' || !csvText.trim()) {
    return { questions, errors: ['CSV content is empty.'] };
  }

  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      questions,
      errors: ['CSV must include a header row and at least one question row.'],
    };
  }

  const headers = splitCsvRow(lines[0]).map(normalizeCsvHeader);
  const qIdx = headers.findIndex((h) => ['question', 'prompt', 'questiontext'].includes(h));
  const o1Idx = headers.findIndex((h) => ['option1', 'optiona', 'a', 'opt1', 'opta'].includes(h));
  const o2Idx = headers.findIndex((h) => ['option2', 'optionb', 'b', 'opt2', 'optb'].includes(h));
  const o3Idx = headers.findIndex((h) => ['option3', 'optionc', 'c', 'opt3', 'optc'].includes(h));
  const o4Idx = headers.findIndex((h) => ['option4', 'optiond', 'd', 'opt4', 'optd'].includes(h));
  const ansIdx = headers.findIndex((h) =>
    ['correctoption', 'correctanswer', 'correct', 'answer', 'answerkey'].includes(h)
  );

  const missingHeaders = [];
  if (qIdx === -1) missingHeaders.push('question');
  if (o1Idx === -1) missingHeaders.push('option1 / Option A');
  if (o2Idx === -1) missingHeaders.push('option2 / Option B');
  if (ansIdx === -1) missingHeaders.push('correctOption / Correct Answer');

  if (missingHeaders.length > 0) {
    return {
      questions,
      errors: [
        `Invalid CSV headers. Missing: ${missingHeaders.join(', ')}. Expected: question,option1,option2,option3,option4,correctOption (or Question, Option A..D, Correct Answer).`,
      ],
    };
  }

  const optionIndices = [o1Idx, o2Idx, o3Idx, o4Idx].filter((idx) => idx >= 0);

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvRow(lines[i]);
    const prompt = (cells[qIdx] || '').trim();
    const options = optionIndices.map((idx) => (cells[idx] || '').trim());

    if (!prompt) {
      errors.push(`Row ${i + 1}: question is empty.`);
      continue;
    }
    if (prompt.length < 5) {
      errors.push(`Row ${i + 1}: question prompt must be at least 5 characters.`);
      continue;
    }
    if (options.some((opt) => !opt)) {
      errors.push(`Row ${i + 1}: all option columns must be non-empty.`);
      continue;
    }
    if (options.length < 2) {
      errors.push(`Row ${i + 1}: at least 2 options are required.`);
      continue;
    }

    const correctOptionIndex = resolveCorrectIndex(cells[ansIdx], options);
    if (correctOptionIndex < 0 || correctOptionIndex >= options.length) {
      errors.push(`Row ${i + 1}: invalid correctOption "${cells[ansIdx] || ''}".`);
      continue;
    }

    questions.push({
      prompt,
      options,
      correctOptionIndex,
    });
  }

  return { questions, errors };
}

export function parseBulkQuestionsText(text) {
  const errors = [];
  const questions = [];

  if (typeof text !== 'string' || !text.trim()) {
    return { questions, errors: ['Paste one or more questions to import.'] };
  }

  const blocks = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  blocks.forEach((block, idx) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 3) {
      errors.push(`Block ${idx + 1}: expected a question, options, and an Answer line.`);
      return;
    }

    const prompt = lines[0].replace(/^\d+[.)]\s*/, '').trim();
    const options = [];
    let answerRaw = '';

    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i];
      const ansMatch = line.match(/^(?:answer|correct)\s*:\s*(.+)$/i);
      if (ansMatch) {
        answerRaw = ansMatch[1].trim();
        continue;
      }
      const optMatch = line.match(/^[A-Da-d][).]\s*(.+)$/);
      if (optMatch) {
        options.push(optMatch[1].trim());
      } else {
        options.push(line);
      }
    }

    if (prompt.length < 5) {
      errors.push(`Block ${idx + 1}: question must be at least 5 characters.`);
      return;
    }
    if (options.length < 2) {
      errors.push(`Block ${idx + 1}: at least 2 options are required.`);
      return;
    }

    const correctOptionIndex = resolveCorrectIndex(answerRaw, options);
    if (correctOptionIndex < 0 || correctOptionIndex >= options.length) {
      errors.push(`Block ${idx + 1}: missing or invalid Answer (e.g. "Answer: A").`);
      return;
    }

    questions.push({
      prompt,
      options: options.slice(0, 6),
      correctOptionIndex,
    });
  });

  return { questions, errors };
}

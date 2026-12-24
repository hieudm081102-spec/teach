const OPS = {
  ADD: "+",
  SUBTRACT: "−",
  MULTIPLY: "×",
  DIVIDE: "÷",
};

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function makeQuestion(operation, max) {
  let a, b, answer;
  if (operation === "ADD") {
    a = randomInt(0, max);
    b = randomInt(0, max - a);
    answer = a + b;
  } else if (operation === "SUBTRACT") {
    a = randomInt(0, max);
    b = randomInt(0, a);
    answer = a - b;
  } else if (operation === "MULTIPLY") {
    const factors = [2, 3, 4, 5];
    const possible = factors.flatMap((x) =>
      factors.map((y) => [x, y])
    ).filter(([x, y]) => x * y <= max);
    if (!possible.length) return makeQuestion("ADD", max);
    [a, b] = possible[randomInt(0, possible.length - 1)];
    answer = a * b;
  } else {
    const divisors = [2, 3, 4, 5].filter((n) => n <= max);
    if (!divisors.length) return makeQuestion("ADD", max);
    b = divisors[randomInt(0, divisors.length - 1)];
    const maxQuotient = Math.floor(max / b);
    a = b * randomInt(1, Math.max(1, maxQuotient));
    answer = a / b;
  }

  const symbol = OPS[operation];
  const steps = operation === "ADD"
    ? [`Cộng ${a} với ${b}.`, `Kết quả là ${answer}.`]
    : operation === "SUBTRACT"
      ? [`Lấy ${a} trừ ${b}.`, `Kết quả là ${answer}.`]
      : operation === "MULTIPLY"
        ? [`Tính ${a} nhóm, mỗi nhóm có ${b}.`, `${a} × ${b} = ${answer}.`]
        : [`Tìm số mà ${b} nhân với số đó bằng ${a}.`, `${a} ÷ ${b} = ${answer}.`];

  return {
    question_type: "ARITHMETIC",
    question_text: `${a} ${symbol} ${b} = ?`,
    operand_a: a,
    operand_b: b,
    operator: symbol,
    correct_answer: String(answer),
    solution: `${a} ${symbol} ${b} = ${answer}`,
    solution_steps: steps,
  };
}

export function generateQuestions(operations, max, count) {
  const questions = [];
  const seen = new Set();
  let attempts = 0;

  while (questions.length < count && attempts < count * 100) {
    const op = operations[questions.length % operations.length];
    const q = makeQuestion(op, max);
    const key = `${q.operand_a}:${q.operator}:${q.operand_b}`;
    attempts += 1;
    if (seen.has(key) && attempts < count * 70) continue;
    seen.add(key);
    questions.push({ ...q, question_number: questions.length + 1 });
  }

  while (questions.length < count) {
    const op = operations[questions.length % operations.length];
    questions.push({
      ...makeQuestion(op, max),
      question_number: questions.length + 1,
    });
  }
  return questions;
}

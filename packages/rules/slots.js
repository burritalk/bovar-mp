export const FILES = ["B", "C", "D", "E", "F", "G"];
export const SETUP_FILES = ["C", "D", "E", "F"];
export const BASE_BUDGET = 15;
export const MAT2_BONUS = 2;
export const UNDEAD_KING_COST = 2;
export const MAX_NON_KING_PIECES = 7;

export const UNIT_META = {
  pawn:   { name: "Пешка",  short: "П",  cost: 1 },
  knight: { name: "Конь",   short: "К",  cost: 3 },
  bishop: { name: "Слон",   short: "С",  cost: 3 },
  rook:   { name: "Ладья",  short: "Л",  cost: 5 },
  queen:  { name: "Ферзь",  short: "Ф",  cost: 9 },
  king:   { name: "Король", short: "КР", cost: 0 },
  shield: { name: "Щит",    short: "Щ",  cost: 0 },
};

export function makeEmptyBoard() {
  return Array.from({ length: 8 }, () => Array(6).fill(null));
}

export function canPlaceOnSetupSquare(side, type, evo, r, c) {
  const allowedRows = side === "w" ? [6, 7] : [0, 1];
  if (!allowedRows.includes(r)) return false;
  if (SETUP_FILES.includes(FILES[c])) return true;
  if (type === "queen" && evo && (c === 0 || c === 5)) return true;
  return false;
}

export function getBudget(ability) {
  return ability === "mat2" ? BASE_BUDGET + MAT2_BONUS : BASE_BUDGET;
}

export function validateSidePieces(side, ability, pieces) {
  if (!Array.isArray(pieces)) return { ok: false, error: "invalid_pieces" };

  let cost = 0;
  let nonKing = 0;
  let kings = 0;
  let evoCount = 0;
  const isUndead = ability === "undead";

  for (const item of pieces) {
    if (!item || !UNIT_META[item.type]) return { ok: false, error: "invalid_unit" };
    if (!canPlaceOnSetupSquare(side, item.type, Boolean(item.evo), item.r, item.c)) {
      return { ok: false, error: "invalid_square" };
    }
    if (item.evo) evoCount++;
    if (item.type === "king") {
      kings++;
      if (isUndead) {
        cost += UNDEAD_KING_COST;
        nonKing++;
      }
    } else if (item.type !== "shield") {
      cost += UNIT_META[item.type].cost;
      nonKing++;
    }
  }

  if (kings > 1) return { ok: false, error: "too_many_kings" };
  if (nonKing > MAX_NON_KING_PIECES) return { ok: false, error: "too_many_pieces" };
  if (ability !== "evo" && evoCount > 0) return { ok: false, error: "evo_not_allowed" };
  if (evoCount > 1) return { ok: false, error: "too_many_evo" };
  if (cost > getBudget(ability)) return { ok: false, error: "budget_exceeded" };

  return { ok: true, cost, nonKing, kings };
}

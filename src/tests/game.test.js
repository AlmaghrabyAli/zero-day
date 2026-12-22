import { describe, expect, it } from 'vitest';
import {
  computeMissionStars,
  computeRankKey,
  computeRoundPoints,
  decryptGameCandidate,
  formatMatrixString,
  generateGameRound,
  normalizeAnswer,
  parseHillMatrixInput,
} from '../components/game/puzzleGenerator.js';

describe('6x3 randomized game puzzle generator & scoring', () => {
  it('generates solvable randomized rounds for all 6 ciphers and round-trips real decryption', async () => {
    const cases = [
      { id: 'caesar', toCandidate: (r) => ({ shift: r.params.shift }) },
      { id: 'rail-fence', toCandidate: (r) => ({ rails: r.params.rails }) },
      { id: 'vigenere', toCandidate: (r) => ({ key: r.params.key }) },
      { id: 'playfair', toCandidate: (r) => ({ key: r.params.key }) },
      { id: 'hill', toCandidate: (r) => ({ matrixText: formatMatrixString(r.params.matrix) }) },
      { id: 'rsa', toCandidate: (r) => ({ rsaD: r.params.d }) },
    ];

    for (const c of cases) {
      for (let roundNum = 1; roundNum <= 3; roundNum += 1) {
        const round = await generateGameRound(c.id, roundNum, []);
        expect(round.cipherId).toBe(c.id);
        expect(round.ciphertext).toBeTruthy();
        expect(round.expectedAnswer).toBeTruthy();
        expect(round.ciphertext).not.toBe(round.expectedAnswer);

        const decrypted = await decryptGameCandidate(round, c.toCandidate(round));
        expect(decrypted.ok).toBe(true);
        expect(normalizeAnswer(decrypted.output)).toBe(normalizeAnswer(round.expectedAnswer));
      }
    }
  });

  it('avoids repeating the same plaintext when excluded list is provided', async () => {
    const seen = [];
    for (let i = 0; i < 3; i += 1) {
      const r = await generateGameRound('caesar', i + 1, seen);
      expect(seen).not.toContain(r.plaintext);
      seen.push(r.plaintext);
    }
    expect(new Set(seen).size).toBe(3);
  });

  it('computes stars, points, bonuses, matrix parsing, and ranks cleanly', () => {
    expect(computeMissionStars(0, 0)).toBe(3);
    expect(computeMissionStars(1, 0)).toBe(2);
    expect(computeMissionStars(1, 3)).toBe(1);

    const pts = computeRoundPoints({
      basePoints: 150,
      timeLeft: 40,
      timerEnabled: true,
      streak: 3,
      hintsUsed: 0,
      wrongAttempts: 0,
    });
    expect(pts.speedBonus).toBe(60);
    expect(pts.streakBonus).toBe(70);
    expect(pts.total).toBe(280);

    expect(parseHillMatrixInput('3,3,2,5')).toEqual([
      [3, 3],
      [2, 5],
    ]);
    expect(parseHillMatrixInput('1,2,3')).toBeNull();

    expect(computeRankKey(0, 0)).toBe('rookie');
    expect(computeRankKey(400, 3)).toBe('agent');
    expect(computeRankKey(1000, 8)).toBe('analyst');
    expect(computeRankKey(1700, 12)).toBe('hunter');
    expect(computeRankKey(2500, 18)).toBe('legend');
  });
});

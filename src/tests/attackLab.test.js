import { describe, expect, it } from 'vitest';
import { caesarBruteForce, factorRsaSmall } from '../crypto/attackLab.js';
import { cipher as caesarCipher } from '../crypto/caesar.js';
import { cipher as vigenereCipher } from '../crypto/vigenere.js';
import { cipher as railFenceCipher } from '../crypto/railFence.js';

describe('Attack Lab pure logic', () => {
  it('cracks Caesar ciphertext across all 25 shifts and picks the English shift', async () => {
    const encrypted = await caesarCipher.encrypt(
      'MEET ME AT THE OLD LIBRARY WITH THE SECRET MESSAGE',
      { shift: 7 }
    );
    expect(encrypted.ok).toBe(true);

    const cracked = await caesarBruteForce(encrypted.output);
    expect(cracked.ok).toBe(true);
    expect(cracked.candidates).toHaveLength(25);
    expect(cracked.bestShift).toBe(7);

    const best = cracked.candidates.find((c) => c.isBest);
    expect(best?.shift).toBe(7);
    expect(best?.text).toContain('OLD LIBRARY');
  });

  it('rejects empty input in Caesar brute-force', async () => {
    const res = await caesarBruteForce('   ');
    expect(res.ok).toBe(false);
    expect(res.errorKey).toBe('errors.text.empty');
  });

  it('factors n=3233, e=17 into p=53, q=61, phi=3120, d=2753', () => {
    const res = factorRsaSmall('3233', '17');
    expect(res.ok).toBe(true);
    expect(res.p).toBe('53');
    expect(res.q).toBe('61');
    expect(res.phi).toBe('3120');
    expect(res.d).toBe('2753');
    expect(res.isSemiprime).toBe(true);
  });

  it('rejects RSA moduli >= 10^12 with teaching error', () => {
    const res = factorRsaSmall('1000000000000', '17');
    expect(res.ok).toBe(false);
    expect(res.errorKey).toBe('errors.attackLab.rsaTooLarge');
  });

  it('rejects prime numbers and tiny invalid values for RSA factoring', () => {
    expect(factorRsaSmall('17').errorKey).toBe('errors.attackLab.rsaIsPrime');
    expect(factorRsaSmall('3').errorKey).toBe('errors.attackLab.rsaInvalidN');
  });
});

describe('Game runtime cipher puzzle verification', () => {
  it('generates distinct reversible ciphertexts for all 3 game missions', async () => {
    const m1 = await caesarCipher.encrypt('MEET ME AT THE OLD LIBRARY', { shift: 3 });
    expect(m1.ok).toBe(true);
    expect(m1.output).toBe('PHHW PH DW WKH ROG OLEUDUB');
    expect((await caesarCipher.decrypt(m1.output, { shift: 3 })).output).toBe('MEET ME AT THE OLD LIBRARY');

    const m2 = await vigenereCipher.encrypt('THE KEY IS UNDER THE CLOCK', { key: 'SPY' });
    expect(m2.ok).toBe(true);
    expect((await vigenereCipher.decrypt(m2.output, { key: 'SPY' })).output).toBe('THE KEY IS UNDER THE CLOCK');

    const m3 = await railFenceCipher.encrypt('THE VAULT OPENS AT MIDNIGHT', { rails: 3 });
    expect(m3.ok).toBe(true);
    expect((await railFenceCipher.decrypt(m3.output, { rails: 3 })).output).toBe('THE VAULT OPENS AT MIDNIGHT');
  });
});

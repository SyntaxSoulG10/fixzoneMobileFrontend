import {
  changePasswordSchema,
  emailSchema,
  getPasswordChecks,
  getPasswordStrength,
  passwordSchema,
  resetPasswordSchema,
} from '../validation';

const firstError = (result: { success: boolean; error?: { issues: { message: string; path: PropertyKey[] }[] } }) =>
  result.success ? undefined : result.error!.issues[0];

describe('getPasswordChecks', () => {
  it('reports each rule independently', () => {
    expect(getPasswordChecks('abc')).toEqual({
      minLength: false,
      upper: false,
      lower: true,
      number: false,
      special: false,
    });
    expect(getPasswordChecks('Abcdef1!')).toEqual({
      minLength: true,
      upper: true,
      lower: true,
      number: true,
      special: true,
    });
  });

  it.each(['!', '@', '#', '[', ']', '/', '\\', '?', '-'])('treats %s as a special character', ch => {
    expect(getPasswordChecks(`a${ch}`).special).toBe(true);
  });
});

describe('getPasswordStrength', () => {
  it.each([
    ['', 'none'],
    ['abc', 'weak'],
    ['abcdefgh1', 'medium'],
    ['Abcdefgh1', 'medium'],
    ['Abcdefg1!', 'strong'],
  ])('%s -> %s', (password, expected) => {
    expect(getPasswordStrength(password)).toBe(expected);
  });
});

describe('passwordSchema', () => {
  it('accepts a strong password', () => {
    expect(passwordSchema.safeParse('Str0ng!pass').success).toBe(true);
  });

  it('explains the first failing rule', () => {
    expect(firstError(passwordSchema.safeParse(''))?.message).toBe('Password is required');
    expect(firstError(passwordSchema.safeParse('Abc1!'))?.message).toMatch(/at least 8/);
    expect(firstError(passwordSchema.safeParse('abcdefg1!'))?.message).toMatch(/uppercase/);
  });
});

describe('emailSchema', () => {
  it('trims and validates', () => {
    expect(emailSchema.safeParse('  user@example.com ').success).toBe(true);
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
  });
});

describe('changePasswordSchema', () => {
  const valid = { currentPassword: 'OldPass1!', newPassword: 'NewPass1!', confirmPassword: 'NewPass1!' };

  it('accepts a valid change', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects reusing the current password', () => {
    const issue = firstError(
      changePasswordSchema.safeParse({ ...valid, newPassword: 'OldPass1!', confirmPassword: 'OldPass1!' })
    );
    expect(issue?.path).toEqual(['newPassword']);
  });

  it('rejects a mismatched confirmation', () => {
    const issue = firstError(changePasswordSchema.safeParse({ ...valid, confirmPassword: 'Different1!' }));
    expect(issue).toMatchObject({ path: ['confirmPassword'], message: 'Passwords do not match' });
  });
});

describe('resetPasswordSchema', () => {
  it('requires matching passwords', () => {
    expect(resetPasswordSchema.safeParse({ newPassword: 'NewPass1!', confirmPassword: 'NewPass1!' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ newPassword: 'NewPass1!', confirmPassword: 'nope' }).success).toBe(false);
  });
});

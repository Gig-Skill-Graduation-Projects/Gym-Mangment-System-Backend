import type { User } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { comparePassword, hashPassword } from '../../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/tokens';

let dummyHashPromise: Promise<string> | null = null;
const getDummyHash = () => (dummyHashPromise ??= hashPassword('unused-password'));

const toPublicUser = (u: User) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  role: u.role,
  mustChangePassword: u.mustChangePassword,
});

const issueSession = (u: User) => ({
  accessToken: signAccessToken(u.id),
  refreshToken: signRefreshToken(u.id, u.tokenVersion),
  user: toPublicUser(u),
});

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await comparePassword(password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
  if (!user.isActive) throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is not active.');
  return issueSession(user);
}

export async function refresh(token: string | undefined) {
  const invalid = new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Sign in again.');
  if (!token) throw invalid;
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw invalid;
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user?.isActive || user.tokenVersion !== payload.ver) throw invalid; 
  return issueSession(user);
}

export async function logout(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(newPassword),
      mustChangePassword: false,
      tokenVersion: { increment: 1 },
    },
  });
  return issueSession(updated);
}

export async function me(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { memberProfile: { select: { id: true } }, trainerProfile: { select: { id: true, specialty: true } } },
  });
  return {
    ...toPublicUser(user),
    phone: user.phone,
    memberProfile: user.memberProfile,
    trainerProfile: user.trainerProfile,
  };
}

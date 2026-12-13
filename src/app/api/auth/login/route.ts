import { NextResponse, type NextRequest } from 'next/server';
import {
  generateJti,
  getOriginFromRequest,
  isOwnerAdminEmail,
  runDummyPasswordCheck,
  setSessionCookie,
  signToken,
  verifyPassword,
} from '@/lib/auth';
import {
  createActivityLog,
  getStoreState,
  getUserCredential,
  makeInitials,
  nowTimeString,
  saveStoreState,
} from '@/lib/db';
import { checkEmailRateLimit, sendMagicLinkEmail } from '@/lib/email';
import {
  hasAnyBackofficePermission,
  resolveActorFromSession,
  resolvePermissionsForRole,
  scopeStateForActor,
} from '@/lib/rbac';
import {
  checkRateLimit,
  clearFailedLogins,
  getClientIp,
  isLoginLockedOut,
  MAX_EMAIL_LENGTH,
  MAX_PASSWORD_LENGTH,
  parseJsonObject,
  recordFailedLogin,
  verifySameOrigin,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const GENERIC_MAGIC_MESSAGE =
  'Si un compte actif correspond à cette adresse, un lien magique a été envoyé par e-mail.';

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ip = getClientIp(request);
  if (!checkRateLimit(`login:ip:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { error: 'Trop de tentatives de connexion. Patientez une minute.' },
      { status: 429 }
    );
  }

  const parsed = await parseJsonObject(request);
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = body.remember !== false;
  const method = typeof body.method === 'string' ? body.method : 'password';

  if (
    !rawEmail ||
    rawEmail.length > MAX_EMAIL_LENGTH ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
  ) {
    return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
  }

  try {
    const state = await getStoreState();

    // Magic Link flow: sends a real single-use signed email link; NEVER returns magicUrl in JSON
    if (method === 'magic') {
      if (!state.settings.authMethods.magicLink) {
        return NextResponse.json(
          { error: 'La connexion par lien magique est désactivée dans les paramètres.' },
          { status: 403 }
        );
      }
      if (!checkEmailRateLimit(`magic:${rawEmail}`)) {
        return NextResponse.json(
          { error: 'Trop de demandes de lien magique. Patientez une minute.' },
          { status: 429 }
        );
      }

      const matched = state.users.find(
        (u) => u.email.toLowerCase() === rawEmail && u.status === 'Actif'
      );
      if (!matched) {
        return NextResponse.json({
          success: true,
          magicSent: true,
          message: GENERIC_MAGIC_MESSAGE,
        });
      }

      const token = signToken(
        { kind: 'magic', jti: generateJti(), email: matched.email },
        15 * 60
      );
      const origin = getOriginFromRequest(request);
      const magicUrl = `${origin}/api/auth/magic?token=${encodeURIComponent(token)}`;

      const emailResult = await sendMagicLinkEmail({
        to: matched.email,
        productName: state.settings.productName,
        magicUrl,
      });

      const log = createActivityLog(
        { name: matched.name, initials: matched.initials, role: matched.roleLabel },
        {
          verb: 'a demandé un lien magique pour',
          targetName: matched.email,
          subtitle: emailResult.delivered
            ? 'E-mail envoyé via Resend · Usage unique (15 min)'
            : 'Lien généré · Livraison e-mail non confirmée',
          category: 'Connexions',
          changeFrom: 'Hors ligne',
          changeTo: 'Lien magique envoyé',
          reason: 'Demande de connexion sans mot de passe',
        }
      );
      state.logs = [log, ...state.logs];
      await saveStoreState(state);

      return NextResponse.json({
        success: true,
        magicSent: true,
        message: GENERIC_MAGIC_MESSAGE,
        emailResult: {
          delivered: emailResult.delivered,
          provider: emailResult.provider,
          warning: emailResult.delivered ? undefined : emailResult.warning,
        },
      });
    }

    // Classic Email + Password sign-in
    if (!state.settings.authMethods.emailPassword) {
      return NextResponse.json(
        { error: 'La connexion par e-mail et mot de passe est désactivée dans les paramètres.' },
        { status: 403 }
      );
    }

    if (!password || password.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json({ error: 'Identifiants invalides.' }, { status: 400 });
    }

    const lockout = isLoginLockedOut(rawEmail);
    if (lockout.locked) {
      return NextResponse.json(
        {
          error: `Trop de tentatives échouées. Compte temporairement verrouillé (${Math.ceil(
            lockout.retryAfterSec / 60
          )} min).`,
        },
        { status: 429 }
      );
    }

    const matchedUser = state.users.find((u) => u.email.toLowerCase() === rawEmail);
    const credential = matchedUser ? await getUserCredential(rawEmail) : null;

    // Verify password BEFORE disclosing account status to prevent account/status enumeration & timing side-channels
    let passwordValid = false;
    if (matchedUser && credential?.passwordHash) {
      passwordValid = verifyPassword(password, credential.passwordHash);
    } else {
      runDummyPasswordCheck(password);
    }

    if (!matchedUser || !passwordValid) {
      const { lockedNow } = recordFailedLogin(rawEmail, state.settings.security.maxLoginAttempts);
      if (lockedNow && matchedUser) {
        const alertLog = createActivityLog(
          { name: 'Système', initials: 'SY', role: 'Sécurité' },
          {
            verb: 'a bloqué temporairement les tentatives sur',
            targetName: matchedUser.email,
            subtitle: `${state.settings.security.maxLoginAttempts} tentatives échouées consécutives`,
            category: 'Sécurité',
            changeFrom: 'Tentatives multiples',
            changeTo: 'Verrouillage 15 min',
            reason: 'Protection anti brute-force',
          }
        );
        state.logs = [alertLog, ...state.logs];
        await saveStoreState(state);
      }
      return NextResponse.json(
        { error: 'Adresse e-mail ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    const isOwner = isOwnerAdminEmail(rawEmail);
    if (!isOwner && matchedUser.status === 'Suspendu') {
      return NextResponse.json(
        { error: 'Ce compte est suspendu. Contactez un Super administrateur.' },
        { status: 403 }
      );
    }
    if (!isOwner && matchedUser.status === 'En attente') {
      return NextResponse.json(
        { error: "Votre compte est en attente de validation par un administrateur." },
        { status: 403 }
      );
    }
    if (!isOwner && matchedUser.status === 'Invité') {
      return NextResponse.json(
        { error: "Veuillez d'abord activer votre compte via le lien d'invitation reçu par e-mail." },
        { status: 403 }
      );
    }

    clearFailedLogins(rawEmail);

    const t = nowTimeString();
    state.users = state.users.map((u) =>
      u.id === matchedUser.id
        ? {
            ...u,
            lastActive: "à l'instant",
            lastActiveMinutes: 0,
            sessionsMonth: u.sessionsMonth + 1,
            recentEvents: [
              {
                title: 'Connexion réussie (e-mail & mot de passe)',
                detail: 'Mot de passe vérifié · Session HttpOnly',
                time: `Aujourd'hui · ${t}`,
              },
              ...u.recentEvents,
            ],
          }
        : u
    );

    const resolvedRoleId = isOwner ? 'super_admin' : matchedUser.roleId;
    const resolvedRoleObj = state.roles.find((r) => r.id === resolvedRoleId);
    const resolvedRoleLabel = isOwner
      ? 'Super admin'
      : resolvedRoleObj?.name || matchedUser.roleLabel;

    const permissions = resolvePermissionsForRole(resolvedRoleId, state.roles, isOwner);
    const isSuperAdmin = isOwner || resolvedRoleId === 'super_admin';
    const hasBackofficeAccess = hasAnyBackofficePermission(permissions, isSuperAdmin);

    const sessionData = {
      email: matchedUser.email,
      name: matchedUser.name,
      initials: matchedUser.initials || makeInitials(matchedUser.name),
      role: resolvedRoleLabel,
      sv: matchedUser.sessionVersion ?? 0,
    };

    const log = createActivityLog(sessionData, {
      verb: "s'est connecté via",
      targetName: 'E-mail & mot de passe',
      subtitle: `${rawEmail} · Rôle ${resolvedRoleLabel}`,
      category: 'Connexions',
      changeFrom: 'Hors ligne',
      changeTo: 'Connecté',
      reason: 'Connexion authentifiée à PulseAdmin',
    });
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    const actor = resolveActorFromSession(
      { ...sessionData, exp: Math.floor(Date.now() / 1000) + 3600 },
      nextState
    );

    const res = NextResponse.json({
      success: true,
      admin: {
        email: sessionData.email,
        name: sessionData.name,
        initials: sessionData.initials,
        role: sessionData.role,
        roleId: resolvedRoleId,
      },
      permissions,
      isSuperAdmin,
      hasBackofficeAccess,
      memberProfile: nextState.users.find((u) => u.id === matchedUser.id) ?? matchedUser,
      state: hasBackofficeAccess && actor ? scopeStateForActor(nextState, actor) : undefined,
    });
    setSessionCookie(
      res,
      sessionData,
      remember,
      state.settings.security.sessionTimeoutHours
    );
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}

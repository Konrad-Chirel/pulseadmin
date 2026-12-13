import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_DEMO_SESSION,
  getOriginFromRequest,
  isOwnerAdminEmail,
  isShareableDemoAdminEmail,
  setSessionCookie,
  SHAREABLE_DEMO_ADMIN,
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
import { hasAnyBackofficePermission, resolvePermissionsForRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const remember = body.remember !== false;
    const method = typeof body.method === 'string' ? body.method : 'password';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rawEmail || !emailRegex.test(rawEmail)) {
      return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
    }

    const state = await getStoreState();

    // Magic Link flow: sends a REAL email containing a signed 15-minute link!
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

      const token = signToken({ kind: 'magic', email: rawEmail }, 15 * 60);
      const origin = getOriginFromRequest(request);
      const magicUrl = `${origin}/api/auth/magic?token=${encodeURIComponent(token)}`;

      const emailResult = await sendMagicLinkEmail({
        to: rawEmail,
        productName: state.settings.productName,
        magicUrl,
      });

      const log = createActivityLog(DEFAULT_DEMO_SESSION, {
        verb: 'a généré un lien magique pour',
        targetName: rawEmail,
        subtitle: emailResult.delivered
          ? 'E-mail envoyé via Resend · Valable 15 min'
          : emailResult.warning || 'Lien temporaire généré · Valable 15 min',
        category: 'Connexions',
        changeFrom: 'Hors ligne',
        changeTo: 'Lien magique envoyé',
        reason: 'Demande de connexion sans mot de passe',
      });
      state.logs = [log, ...state.logs];
      await saveStoreState(state);

      return NextResponse.json({
        success: true,
        magicSent: true,
        magicUrl,
        emailResult,
      });
    }

    // Classic Email + Password sign-in (verified against scrypt hash in PostgreSQL)
    if (!state.settings.authMethods.emailPassword) {
      return NextResponse.json(
        { error: 'La connexion par e-mail et mot de passe est désactivée dans les paramètres.' },
        { status: 403 }
      );
    }

    if (!password) {
      return NextResponse.json({ error: 'Veuillez saisir votre mot de passe.' }, { status: 400 });
    }

    const matchedUser = state.users.find((u) => u.email.toLowerCase() === rawEmail);
    const isOwner = isOwnerAdminEmail(rawEmail);
    const isDemoAdmin = isShareableDemoAdminEmail(rawEmail);

    if (matchedUser) {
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
    }

    const credential = await getUserCredential(rawEmail);

    if (credential?.passwordHash) {
      const valid = verifyPassword(password, credential.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: 'Adresse e-mail ou mot de passe incorrect.' },
          { status: 401 }
        );
      }
    } else if (isDemoAdmin) {
      if (!timingSafeStringEqual(password, SHAREABLE_DEMO_ADMIN.defaultPassword)) {
        return NextResponse.json(
          { error: 'Adresse e-mail ou mot de passe incorrect.' },
          { status: 401 }
        );
      }
    } else if (credential?.provider === 'google') {
      return NextResponse.json(
        {
          error:
            'Ce compte est lié à Google. Cliquez sur « Continuer avec Google » ou utilisez « Mot de passe oublié » pour définir un mot de passe.',
        },
        { status: 401 }
      );
    } else {
      return NextResponse.json(
        { error: 'Adresse e-mail ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    const t = nowTimeString();
    if (matchedUser) {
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
    }

    const resolvedRoleId = isOwner
      ? 'super_admin'
      : matchedUser?.roleId || (isDemoAdmin ? SHAREABLE_DEMO_ADMIN.roleId : 'user');
    const resolvedRoleObj = state.roles.find((r) => r.id === resolvedRoleId);
    const resolvedRoleLabel = isOwner
      ? 'Super admin'
      : resolvedRoleObj?.name || matchedUser?.roleLabel || (isDemoAdmin ? 'Admin' : 'Utilisateur');

    const permissions = resolvePermissionsForRole(resolvedRoleId, state.roles, isOwner);
    const isSuperAdmin = isOwner || resolvedRoleId === 'super_admin';
    const hasBackofficeAccess = hasAnyBackofficePermission(permissions, isSuperAdmin);

    const sessionData = matchedUser
      ? {
          email: matchedUser.email,
          name: matchedUser.name,
          initials: matchedUser.initials || makeInitials(matchedUser.name),
          role: resolvedRoleLabel,
        }
      : isDemoAdmin
        ? {
            email: SHAREABLE_DEMO_ADMIN.email,
            name: SHAREABLE_DEMO_ADMIN.name,
            initials: SHAREABLE_DEMO_ADMIN.initials,
            role: resolvedRoleLabel,
          }
        : {
            ...DEFAULT_DEMO_SESSION,
            email: rawEmail,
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

    const res = NextResponse.json({
      success: true,
      admin: { ...sessionData, roleId: resolvedRoleId },
      permissions,
      isSuperAdmin,
      hasBackofficeAccess,
      memberProfile: matchedUser ?? null,
      state: hasBackofficeAccess ? nextState : undefined,
    });
    setSessionCookie(res, sessionData, remember);
    return res;
  } catch {
    return NextResponse.json({ error: 'Requête de connexion invalide.' }, { status: 400 });
  }
}

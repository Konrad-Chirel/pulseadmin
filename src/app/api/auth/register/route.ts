import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword, isOwnerAdminEmail, setSessionCookie } from '@/lib/auth';
import {
  createActivityLog,
  getStoreState,
  makeInitials,
  nowTimeString,
  saveStoreState,
  saveUserCredential,
  todayFrDate,
} from '@/lib/db';
import { hasAnyBackofficePermission, resolvePermissionsForRole } from '@/lib/rbac';
import {
  checkRateLimit,
  getClientIp,
  isEmailAllowedForDomains,
  MAX_EMAIL_LENGTH,
  parseJsonObject,
  validatePasswordPolicy,
  verifySameOrigin,
} from '@/lib/security';
import type { PlatformUser } from '@/types/pulseadmin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const csrfError = verifySameOrigin(request);
  if (csrfError) return csrfError;

  const ip = getClientIp(request);
  if (!checkRateLimit(`register:ip:${ip}`, 8, 60_000)) {
    return NextResponse.json(
      { error: "Trop de tentatives d'inscription. Patientez une minute." },
      { status: 429 }
    );
  }

  const parsed = await parseJsonObject(request);
  if (parsed.error) return parsed.error;
  const body = parsed.data;

  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return NextResponse.json({ error: 'Requête bloquée.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const remember = body.remember !== false;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: 'Veuillez saisir votre nom complet (entre 2 et 80 caractères).' },
      { status: 400 }
    );
  }
  if (!rawEmail || rawEmail.length > MAX_EMAIL_LENGTH || !emailRegex.test(rawEmail)) {
    return NextResponse.json({ error: 'Adresse e-mail invalide.' }, { status: 400 });
  }

  try {
    const state = await getStoreState();

    if (!state.settings.authMethods.emailPassword) {
      return NextResponse.json(
        { error: "L'inscription par e-mail et mot de passe est désactivée par l'administrateur." },
        { status: 403 }
      );
    }

    if (state.settings.accessMode === 'invite') {
      return NextResponse.json(
        {
          error:
            "Les inscriptions publiques sont fermées (mode « Sur invitation uniquement »). Demandez une invitation à un administrateur.",
        },
        { status: 403 }
      );
    }

    if (
      state.settings.restrictDomains &&
      state.settings.allowedDomains.length > 0 &&
      !isEmailAllowedForDomains(rawEmail, state.settings.allowedDomains)
    ) {
      return NextResponse.json(
        { error: "Votre domaine e-mail n'est pas autorisé sur cette plateforme." },
        { status: 403 }
      );
    }

    const policyError = validatePasswordPolicy(
      password,
      state.settings.security.enforceStrongPassword
    );
    if (policyError) {
      return NextResponse.json({ error: policyError }, { status: 400 });
    }

    const exists =
      isOwnerAdminEmail(rawEmail) ||
      state.users.some((u) => u.email.toLowerCase() === rawEmail);
    if (exists) {
      return NextResponse.json(
        { error: 'Impossible de finaliser cette inscription. Essayez de vous connecter.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const savedCred = await saveUserCredential({
      email: rawEmail,
      passwordHash,
      provider: 'password',
    });
    if (!savedCred) {
      return NextResponse.json(
        { error: 'Impossible de sauvegarder vos identifiants. Réessayez.' },
        { status: 503 }
      );
    }

    const defaultRole =
      state.roles.find((r) => r.isDefault) ||
      state.roles.find((r) => r.id === 'user') || {
        id: 'user',
        name: 'Utilisateur',
      };

    const isPending = state.settings.accessMode === 'manual';
    const initials = makeInitials(name);
    const t = nowTimeString();
    const userId = `usr_${Date.now().toString(36)}_${Math.floor(Math.random() * 900 + 100)}`;

    const newUser: PlatformUser = {
      id: userId,
      name,
      initials,
      email: rawEmail,
      status: isPending ? 'En attente' : 'Actif',
      roleId: defaultRole.id,
      roleLabel: defaultRole.name,
      plan: 'Free',
      registeredAt: todayFrDate(),
      registeredIso: new Date().toISOString().slice(0, 10),
      lastActive: isPending ? 'En attente de validation' : "à l'instant",
      lastActiveMinutes: isPending ? 999999 : 0,
      country: 'France',
      device: 'Navigateur web',
      sessionsMonth: isPending ? 0 : 1,
      completedCourses: 0,
      supportTickets: 0,
      sessionVersion: 0,
      recentEvents: [
        {
          title: isPending
            ? 'Inscription créée (en attente de validation)'
            : 'Compte créé par inscription classique',
          detail: 'Authentification e-mail & mot de passe sécurisé',
          time: `Aujourd'hui · ${t}`,
        },
      ],
    };

    const log = createActivityLog(
      { name, initials, role: defaultRole.name },
      {
        verb: isPending ? 'a demandé une inscription pour' : "s'est inscrit sur",
        targetName: rawEmail,
        subtitle: isPending
          ? 'Validation manuelle requise par un administrateur'
          : `Rôle ${defaultRole.name} · Mot de passe haché enregistré`,
        category: 'Comptes',
        changeFrom: 'Nouveau visiteur',
        changeTo: isPending ? 'En attente' : 'Actif',
        reason: 'Inscription classique depuis la page de connexion',
      }
    );

    state.users = [newUser, ...state.users];
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    await saveStoreState(state);

    if (isPending) {
      return NextResponse.json(
        {
          success: true,
          pendingApproval: true,
          message:
            'Compte créé ! Un administrateur doit valider votre accès avant votre première connexion.',
        },
        { status: 201 }
      );
    }

    const permissions = resolvePermissionsForRole(newUser.roleId, state.roles, false);
    const hasBackofficeAccess = hasAnyBackofficePermission(permissions, false);

    const sessionData = {
      email: newUser.email,
      name: newUser.name,
      initials: newUser.initials,
      role: newUser.roleLabel,
      sv: 0,
    };

    const res = NextResponse.json(
      {
        success: true,
        pendingApproval: false,
        admin: {
          email: sessionData.email,
          name: sessionData.name,
          initials: sessionData.initials,
          role: sessionData.role,
          roleId: newUser.roleId,
        },
        permissions,
        isSuperAdmin: false,
        hasBackofficeAccess,
        memberProfile: newUser,
      },
      { status: 201 }
    );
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
